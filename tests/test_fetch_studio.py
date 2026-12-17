import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import fetch_studio


class ModuleRegistrationTest(unittest.TestCase):
    def collect(self, register, response):
        page = "_F_cssRowKey='css'; _F_combinedSignature='sig';"
        url = "https://studio.youtube.com/s/_/creatorstudio/_/js/k=v/am=a/excm=core/m=core,init"
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            (out / "creatorstudio.js").write_text(
                "_ModuleManager_initialize('core/init/channel_dashboard',['init']);"
                f'try{{_.{register}("init");}}catch(e){{}}'
            )
            with patch.object(fetch_studio, "download", return_value=response) as download:
                fetch_studio.modules(page, url, out)
                download.assert_called_once()
                self.assertTrue(download.call_args.args[0].endswith("/m=channel_dashboard"))

    def test_minified_name_depends_on_build(self):
        for name in ("jd", "kd", "newName"):
            with self.subTest(name=name):
                self.collect(name, f'try{{_.{name}("channel_dashboard");}}catch(e){{}}')

    def test_unrelated_call_is_not_registration(self):
        with self.assertRaisesRegex(ValueError, "Missing module registrations"):
            self.collect("jd", '_.kd("channel_dashboard");')
