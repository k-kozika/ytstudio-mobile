"""List width literals from the saved Studio UI without executing its bundles.

Run from the repository root. Positions are one-based in the original files,
including escapes in _F_installCss. A hit is a source location, not a UI bug.
"""
import argparse
import csv
import re
import sys
from bisect import bisect_right
from pathlib import Path

# Scan the literal string in place to retain positions even on minified lines.
RULE = re.compile(r"([^{};]+)\{([^{}]*)\}")
DECLARATION = re.compile(
    r"(?:^|;)\s*((?:min-)?(?:width|inline-size)|flex(?:-basis)?|"
    r"grid-template-columns|--(?![\w-]*max-width)[\w-]*width)\s*:\s*([^;]+)"
)
PIXELS = re.compile(r"(?<![\w.-])(\d+(?:\.\d+)?)px\b")
ATTRIBUTE = re.compile(r'\s((?:min-)?width)="(\d+)(?:px)?"')
SCOPE = re.compile(r'css_build_scope:([\w-]+)--')
ASSIGNMENT = re.compile(
    r"""(?<![\w-])((?:style\.)?(?:minWidth|width)|"""
    r"""(?!\w*[Mm]ax)\w*(?:DialogWidth|dialogWidth|DialogMinWidth|dialogMinWidth|"""
    r"""panelWidth|playerWidth))\s*[:=]\s*["'`]?(\d+)(?:px)?\b(?![.%])"""
)


def stylesheet(text, minimum):
    for rule in RULE.finditer(text):
        for decl in DECLARATION.finditer(rule[2]):
            prop, value = decl.groups()
            pixels = [float(px) for px in PIXELS.findall(value)]
            if not pixels or max(pixels) < minimum:
                # An inbox row, for example, splits 400px into five small tracks.
                if not (prop == "grid-template-columns" and "(" not in value
                        and sum(pixels) >= minimum):
                    continue
            if prop.startswith("--"):
                kind = "variable"
            elif prop.startswith("flex") or prop.startswith("grid"):
                kind = "layout"
            elif re.fullmatch(r"\d+(?:\.\d+)?px(?:!important)?", value):
                kind = "literal"
            else:
                kind = "expression"
            selector = " ".join(rule[1].split()).replace(r'\"', '"')
            yield rule.start(2) + decl.start(1), kind, selector, prop, value


def javascript(line, minimum):
    # The Polymer template's scope is useful for distinguishing generic
    # ytcp-dialog attributes. Do not output surrounding JavaScript or text.
    attributes = set()
    for match in ATTRIBUTE.finditer(line):
        if int(match[2]) < minimum:
            continue
        attributes.add(match.start(1))
        start = line.rfind("css_build_scope:", 0, match.start())
        scope = SCOPE.match(line, start) if start >= 0 else None
        yield match.start(1), "attribute", scope[1] if scope else "", *match.groups()
    for match in ASSIGNMENT.finditer(line):
        if match.start(1) not in attributes and int(match[2]) >= minimum:
            yield match.start(1), "script", "", *match.groups()


def scan(path, minimum):
    if path.suffix == ".css":
        text = path.read_text(encoding="utf-8")
        starts = [0, *(m.end() for m in re.finditer("\n", text))]
        for pos, *fields in stylesheet(text, minimum):
            number = bisect_right(starts, pos)
            yield path.as_posix(), number, pos - starts[number - 1] + 1, *fields
        return
    with path.open(encoding="utf-8") as source:
        for number, line in enumerate(source, 1):
            if line.startswith('"use strict";_F_installCss('):
                hits = stylesheet(line, minimum)
            else:
                hits = javascript(line, minimum)
            for pos, kind, selector, prop, value in sorted(hits):
                yield path.as_posix(), number, pos + 1, kind, selector, prop, value


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--min-px", type=int, default=300)
    args = parser.parse_args()
    studio = Path("studio")
    paths = [studio / "creatorstudio.css", studio / "creatorstudio.js",
             *sorted((studio / "modules").glob("*.js"))]
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(("file", "line", "column", "source", "selector_or_scope", "property", "value"))
    for path in paths:
        writer.writerows(scan(path, args.min_px))


if __name__ == "__main__":
    main()
