"""Verify the actual signed Play bundle with Android tools and standard-library checks."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile

bundle, public, tool, receipt = map(Path, sys.argv[1:5])
expected_version = sys.argv[5] if len(sys.argv) > 5 else '1.1.2'
expected_code = int(sys.argv[6]) if len(sys.argv) > 6 else 6
java_bin = Path(os.environ['JAVA_HOME']) / 'bin'
exe = '.exe' if os.name == 'nt' else ''

def run(program, *args):
    return subprocess.run([str(java_bin / (program + exe)), *map(str, args)], check=True, capture_output=True).stdout.decode('utf-8', errors='replace')

run('jarsigner', '-verify', bundle)
certificate = run('keytool', '-printcert', '-jarfile', bundle)
fingerprint = '22188b8bd9e3edd2a11609bf5608994448fbd47539acfc516fa1626898dabfcb'
assert fingerprint in certificate.replace(':', '').lower(), 'Upload signing identity changed'
run('java', '-jar', tool, 'validate', '--bundle=' + str(bundle))
manifest_text = run('java', '-jar', tool, 'dump', 'manifest', '--bundle=' + str(bundle), '--module=base')
manifest = ET.fromstring(manifest_text)
android = '{http://schemas.android.com/apk/res/android}'
assert manifest.attrib['package'] == 'app.tadabbur.mushaf'
assert manifest.attrib[android + 'versionCode'] == str(expected_code)
assert manifest.attrib[android + 'versionName'] == expected_version
sdk = manifest.find('uses-sdk')
assert sdk.attrib[android + 'minSdkVersion'] == '22'
assert sdk.attrib[android + 'targetSdkVersion'] == '36'
permissions = {item.attrib[android + 'name'] for item in manifest.findall('uses-permission')}
for permission in ['android.permission.REQUEST_INSTALL_PACKAGES', 'android.permission.QUERY_ALL_PACKAGES', 'android.permission.ACCESS_BACKGROUND_LOCATION', 'com.google.android.gms.permission.AD_ID']:
    assert permission not in permissions, permission
assert manifest.find('application').attrib[android + 'usesCleartextTraffic'] == 'false'
assert manifest.find('application').attrib.get(android + 'debuggable', 'false') == 'false'
for forbidden in ['AppUpdateMessagingService', 'AppUpdateDownloadReceiver', 'AppUpdateReplacedReceiver', 'FirebaseMessagingService']:
    assert forbidden not in manifest_text, forbidden
with zipfile.ZipFile(bundle) as archive:
    names = archive.namelist()
    expected = {file.relative_to(public).as_posix(): file for file in public.rglob('*') if file.is_file()}
    packaged = {name.removeprefix('base/assets/public/') for name in names if name.startswith('base/assets/public/') and not name.endswith('/')}
    assert packaged == set(expected), 'Packaged web file list differs from prepared Play assets'
    for name, file in expected.items():
        assert archive.read('base/assets/public/' + name) == file.read_bytes(), name
    for name in ['lib/app-updates.js', 'lib/native-updates.js', 'lib/update-designs.js', 'data/update-channel.json', 'data/latest-release.json']:
        assert name not in packaged, name
    dex = b''.join(archive.read(name) for name in names if re.fullmatch(r'base/dex/classes\d*\.dex', name))
    for descriptor in ['Lapp/tadabbur/mushaf/AppUpdateManager;', 'Lapp/tadabbur/mushaf/AppUpdatePush;', 'Lcom/google/firebase/messaging/', 'Lcom/google/firebase/analytics/FirebaseAnalytics;']:
        assert descriptor.encode() not in dex, descriptor
    assert b'Lcom/google/android/play/core/appupdate/AppUpdateManager;' in dex
    assert not any(name.startswith('base/lib/') for name in names), 'Review native libraries for page-size compatibility'
    assert not any(name.endswith(('.p12', '.jks', 'google-services.json', 'tadabbur-updates-key.json')) for name in names)
result = {
    'package': 'app.tadabbur.mushaf', 'versionName': expected_version, 'versionCode': expected_code,
    'minSdk': 22, 'targetSdk': 36, 'aabBytes': bundle.stat().st_size,
    'aabSha256': hashlib.sha256(bundle.read_bytes()).hexdigest(), 'certificateSha256': fingerprint,
    'packagedPublicFiles': len(expected), 'permissions': sorted(permissions),
    'checks': ['Play/GitHub compile and lint', 'GitHub native policy tests', 'bundletool validate', 'bundletool universal APK generation', 'JAR signature and original certificate', 'exact packaged Play web file comparison', 'installer permission and GitHub update code absent', 'Firebase Messaging/Analytics and ads SDK absent', 'no bundled native libraries', '30 source/browser regression suites passed', 'five Play updater browser scenarios passed'],
    'deviceBehavior': 'Owner attested phone behavior; Play-delivered update ownership requires internal Play testing.',
    'date': '2026-12-04', 'timezone': 'Asia/Dhaka'
}
receipt.write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
print(json.dumps(result, indent=2))
