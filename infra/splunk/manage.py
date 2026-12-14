"""Run inside hrms-splunk. Only the container loopback management port is used."""
import base64
import json
import ssl
import sys
from urllib import error, parse, request

with open("/tmp/defaults/default.yml", encoding="utf-8-sig") as f:
    password = json.load(f)["splunk"]["password"]
auth = base64.b64encode(("admin:" + password).encode()).decode()
# The standalone container generates a self-signed certificate on first boot.
local = ssl._create_unverified_context()


def api(path, data=None):
    payload = parse.urlencode(data).encode() if data else None
    req = request.Request("https://127.0.0.1:8089/" + path, data=payload,
                          headers={"Authorization": "Basic " + auth})
    with request.urlopen(req, context=local, timeout=30) as response:
        return response.read()


if sys.argv[1] == "install":
    views = "servicesNS/admin/search/data/ui/views"
    name = "hrms_service_logs"
    dashboard = sys.stdin.read().lstrip("\ufeff")
    try:
        api(views + "/" + name)
    except error.HTTPError as exc:
        if exc.code != 404:
            raise
        api(views, {"name": name, "eai:data": dashboard})
    else:
        api(views + "/" + name, {"eai:data": dashboard})
    print("http://127.0.0.1:8000/en-US/app/search/" + name)
elif sys.argv[1] == "verify":
    results = api("services/search/jobs/export", {
        "search": 'search index=main source="hrms:*" earliest=-4h '
                  '| stats count(eval(kind="log")) as logs count(eval(kind="inventory")) as inventory by runtime service',
        "output_mode": "json",
    })
    for line in results.splitlines():
        result = json.loads(line).get("result")
        if result:
            print(result["runtime"], result["service"], result["logs"], result["inventory"])
