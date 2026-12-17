"""Rebuild Studio assets from HTML. Requires Python 3.10+ and Node for syntax checks."""
import argparse
import json
import re
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from html import unescape
from pathlib import Path
from urllib.parse import urlsplit, urljoin
from urllib.request import build_opener, HTTPRedirectHandler

ORIGIN = "https://studio.youtube.com"


def mask(value):
    if isinstance(value, dict):
        result = {}
        for i, (key, item) in enumerate(value.items()):
            if re.search(r'UC[\w-]{22}|\d{7,}|[^\w.-]', key) or key.isdigit():
                key = f"redacted_key_{i}"
            result[key] = mask(item)
        return result
    if isinstance(value, list):
        return [mask(item) for item in value]
    if isinstance(value, str):
        if value.strip().startswith(("{", "[")):
            try:
                return json.dumps(mask(json.loads(value)))
            except ValueError:
                pass
        return "[REDACTED]"
    if isinstance(value, bool):
        return False
    return None if value is None else 0


def dump(value):
    return json.dumps(mask(value), indent=2).replace("<", r"\u003c")


def sanitize(page):
    pattern = (r'(?:ytcfg\.set\(|chunkedPrefetchKeys\.push\(|window\.WIZ_global_data = '
               r'|window\.chunkedPrefetchResolvers\[.id-\d+.\]\.resolve\()(?=\{")')
    for match in reversed(list(re.finditer(pattern, page))):
        start = match.end()
        if page.startswith('{"CSI_SERVICE_NAME"', start):
            page = page.replace("'youtube_creator_studio'", '"[REDACTED]"')
            continue
        data, end = json.JSONDecoder().raw_decode(page, start)
        page = page[:start] + dump(data) + page[end:]

    page = re.sub(r"'T': '[^']*'", "'T': '[REDACTED]'", page)
    page = re.sub(r"(window.ytcfg.set\('[^']+', )'[^']*'", r"\1'[REDACTED]'", page)
    page = re.sub(r"\['id-\d+'\]", "['[REDACTED]']", page)
    page = re.sub(r"serverTimeMs:\s*[\d.]+", "serverTimeMs:  0", page)
    page = re.sub(r'nonce="[^"]+"', 'nonce="REDACTED"', page)
    page = re.sub(r'(<meta http-equiv="origin-trial" content=")[^"]+', r'\1[REDACTED]', page)
    if 'Embedded data is redacted.' not in page:
        page = page.replace('<head>', '<head>\n<!-- Embedded data is redacted. String = "[REDACTED]", number = 0, boolean = false. Nulls and container shapes are preserved. -->\n')
    if '[REDACTED]' not in page or re.search(r'UC[\w-]{22}|[\w-]{100,}', page):
        raise ValueError("Unrecognized bootstrap data")
    return page


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def download(url, path):
    parsed = urlsplit(url)
    if (parsed.scheme != "https" or parsed.netloc != "studio.youtube.com"
            or not parsed.path.startswith("/s/") or ".." in parsed.path or parsed.query):
        raise ValueError("Unexpected asset URL")
    opener = build_opener(NoRedirect)
    with opener.open(url, timeout=40) as response:
        types = {"text/css"} if path.suffix == ".css" else {"application/javascript", "text/javascript"}
        if response.status != 200 or response.headers.get_content_type() not in types:
            raise ValueError(f"Unexpected response for {path.name}")
        data = response.read()
    if not data:
        raise ValueError(f"Empty response for {path.name}")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return data.decode()


def assets(page):
    jobs = {}
    for tag, link in re.findall(r'<(script|link)\b[^>]*?\b(?:src|href)="([^"]+)"', page):
        url = urljoin(ORIGIN, unescape(link))
        if not url.startswith(ORIGIN + "/s/"):
            continue
        path = urlsplit(url).path
        if path.startswith("/s/_/creatorstudio/_/js/"):
            jobs["creatorstudio.js"] = url
        elif path.startswith("/s/_/creatorstudio/_/ss/"):
            jobs["creatorstudio.css"] = url
        elif tag == "script" and path.endswith(".js"):
            jobs[Path(path).name] = url
    if not {"creatorstudio.js", "creatorstudio.css"} <= jobs.keys():
        raise ValueError("Expected a YouTube Studio HTML document with JS and CSS links")
    for path in re.findall(r'"(/s/player/[\w./-]+/(?:base\.js|www-player\.css))"', page):
        jobs["player/" + Path(path).name] = ORIGIN + path
    if "player/base.js" not in jobs:
        print("No player URL in HTML. Player skipped.")
    return jobs


# File boundaries depend on navigation order, not just the dependency graph.
LAYOUT = """channel_dashboard OtKSJe dialogs ytd_flow_root_renderer innertube_renderers
extensions video_list live_streaming,analytics,other_sections,channel_monetization
MU8Tuf YtlrJd uhlLGb oHeVD HwlOhd video_metadata_editor W0gSKb video_editor comments
cms channel_copyright OsvhTc Nr0kfe OM7xob a66Lfe PzUdZb oPp5Le oXBWHf acFuVc jBisaf
A4oAVe viUWV e3UtW ojGT6d artist_roster inbox omnisearch_results file_picker cs_sync_mod_chunk""".split()


def modules(page, url, out):
    source = (out / "creatorstudio.js").read_text()
    init = re.search(r"_ModuleManager_initialize\('([\w,:/]+)'", source)
    table = init[1].split("/")
    names = [row.partition(":")[0] for row in table]
    deps = {name: {names[int(i, 36)] for i in row.partition(":")[2].split(",") if i}
            for name, row in zip(names, table)}
    prefix, params = url.split("/k=", 1)
    fields = dict(part.split("=", 1) for part in ("k=" + params).split("/"))
    css = re.search(r"_F_cssRowKey\s*=\s*'([\w.-]+)'", page)[1]
    signature = re.search(r"_F_combinedSignature\s*=\s*'([\w.-]+)'", page)[1]
    requested = set(fields["m"].split(","))
    # The minifier renames the registration function between Studio builds.
    # Identify it by calls registering known startup modules after initialization.
    calls = re.compile(r"""_\.([\w$]+)\(\s*["'](\w+)["']\s*\)""")
    functions = {fn for fn, name in calls.findall(source, init.end()) if name in requested - {"core"}}
    if len(functions) != 1:
        raise ValueError("Cannot identify Studio's module registration function")
    register = functions.pop()
    covered = set()

    def mark(ids):
        pending = list(ids)
        while pending:
            name = pending.pop()
            if name not in covered:
                covered.add(name)
                pending.extend(deps[name])

    def fetch(ids, filename):
        link = (f"{prefix}/k={fields['k']}/ck={css}/am={fields['am']}/d=1"
                f"/exm={','.join(sorted(requested))}/excm={fields['excm']}"
                f"/ed=1/br=1/rs={signature}/m={','.join(ids)}")
        data = download(link, out / "modules" / (filename + ".js"))
        registered = {name for fn, name in calls.findall(data) if fn == register}
        absent = set(ids) - registered
        if absent and not (all(re.fullmatch(r"sy[0-9a-z]+", n) for n in ids)
                           and "var window=this;\n}).call" in data):
            raise ValueError(f"Missing module registrations: {absent}")
        requested.update(ids)
        mark(registered | set(ids))

    mark(requested)
    for group in LAYOUT:
        ids = [n for n in group.split(",") if n in deps and n not in covered]
        if ids:
            fetch(ids, ",".join(ids))

    remaining = set(names) - covered
    roots = sorted(remaining - set().union(*(deps[n] for n in remaining)))
    extra = [n for n in roots if not re.fullmatch(r"sy[0-9a-z]+", n)]
    for i in range(0, len(extra), 125):
        fetch(extra[i:i+125], "additional_modules" + (f"_{i}" if i else ""))
    for name in sorted(set(names) - covered):
        if name not in covered:
            fetch([name], name)
    print(f"Covered {len(covered)} / {len(names)} module definitions")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--html", type=Path, required=True, help="Studio HTML before masking")
    parser.add_argument("--out", type=Path, default=Path("studio"), help="Output directory (default: %(default)s)")
    args = parser.parse_args()
    if args.out.exists():
        parser.error("Output must be a new directory")
    page = args.html.read_text(encoding="utf-8")
    try:
        jobs = assets(page)
        text = sanitize(page)
    except ValueError as error:
        parser.error(str(error))
    for script in re.findall(r"<script\b[^>]*>(.*?)</script>", text, re.S):
        if script.strip():
            subprocess.run(["node", "--check"], input=script, text=True,
                           check=True, stderr=subprocess.DEVNULL)
    with tempfile.TemporaryDirectory(dir=args.out.parent) as tmp:
        out = Path(tmp) / "studio"
        out.mkdir()
        (out / "index.html").write_text(text, encoding="utf-8")
        (out / "ytscframe").mkdir()
        (out / "ytscframe/index.html").write_text("<!DOCTYPE html>")
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(lambda item: download(item[1], out / item[0]), jobs.items()))
        modules(page, jobs["creatorstudio.js"], out)
        for path in out.rglob("*.js"):
            subprocess.run(["node", "--check", path], check=True, stderr=subprocess.DEVNULL)
        out.rename(args.out)


if __name__ == "__main__":
    main()
