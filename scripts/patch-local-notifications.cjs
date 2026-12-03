/* Reproducible permission guard for the pinned MIT-licensed Capacitor plugin.
 * No permission requests or lint suppression. Preserve all upstream license files.
 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const packageRoot=path.resolve(__dirname,'../node_modules/@capacitor/local-notifications');
const plans=[
  {
    "file": "LocalNotificationManager.java",
    "sourceSha256": "220ebee925d15b6de526002f2aa570e5e0a9c5273aac8ddfa5491cc059d5e44a",
    "patchedSha256": "d2f70fd409538ce34e754c2079f69fab14070ae71b0dc1a10bcd0a4289598fce",
    "before": "        } else {\n            try {\n                JSObject notificationJson = new JSObject(localNotification.getSource());\n                LocalNotificationsPlugin.fireReceived(notificationJson);\n            } catch (JSONException e) {}\n            notificationManager.notify(localNotification.getId(), buildNotification);\n        }",
    "after": "        } else {\n            // Tadabbur: skip denied delivery without requesting permission from delivery code.\n            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&\n                context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) !=\n                android.content.pm.PackageManager.PERMISSION_GRANTED) {\n                Logger.warn(Logger.tags(\"LN\"), \"Notification skipped: permission is not granted.\");\n                return;\n            }\n            try {\n                notificationManager.notify(localNotification.getId(), buildNotification);\n            } catch (SecurityException ex) {\n                Logger.warn(Logger.tags(\"LN\"), \"Notification skipped: permission was revoked.\");\n                return;\n            }\n            try {\n                JSObject notificationJson = new JSObject(localNotification.getSource());\n                LocalNotificationsPlugin.fireReceived(notificationJson);\n            } catch (JSONException e) {}\n        }"
  },
  {
    "file": "TimedNotificationPublisher.java",
    "sourceSha256": "c6f39bf6e58524ff33f52d58c7ed72ff8b64d68b89c7c96d21c3c523352bc500",
    "patchedSha256": "ed4dd2af96aed8a049853e6df265961023f6748f18e926d95bb4d18fe8eb1354",
    "before": "        LocalNotificationsPlugin.fireReceived(notificationJson);\n        notificationManager.notify(id, notification);",
    "after": "        // Tadabbur: skip denied delivery without requesting permission from delivery code.\n        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&\n            context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) !=\n            android.content.pm.PackageManager.PERMISSION_GRANTED) {\n            Logger.warn(Logger.tags(\"LN\"), \"Notification skipped: permission is not granted.\");\n            return;\n        }\n        try {\n            notificationManager.notify(id, notification);\n        } catch (SecurityException ex) {\n            Logger.warn(Logger.tags(\"LN\"), \"Notification skipped: permission was revoked.\");\n            return;\n        }\n        LocalNotificationsPlugin.fireReceived(notificationJson);"
  }
];
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function apply(){
 const version=JSON.parse(fs.readFileSync(path.join(packageRoot,'package.json'),'utf8')).version;
 if(version!=='6.1.3')throw Error('Notification guard only supports verified upstream6.1.3; review a new source version before changing the patch.');
 const writes=[];
 // Validate both files completely before changing either file.
 for(const plan of plans){
  const file=path.join(packageRoot,'android/src/main/java/com/capacitorjs/plugins/localnotifications',plan.file),raw=fs.readFileSync(file),hash=digest(raw);
  if(hash===plan.patchedSha256)continue;
  if(hash!==plan.sourceSha256)throw Error('Unrecognized notification source: '+plan.file);
  const text=raw.toString('utf8');if(text.split(plan.before).length!==2)throw Error('Expected delivery block missing: '+plan.file);
  const patched=Buffer.from(text.replace(plan.before,plan.after));
  if(digest(patched)!==plan.patchedSha256)throw Error('Unexpected patched source: '+plan.file);
  writes.push({file,patched});
 }
 for(const {file,patched}of writes)fs.writeFileSync(file,patched);
 console.log('Verified local notification permission guard6.1.3 ('+writes.length+' files updated).');
 return plans.map(({file,sourceSha256,patchedSha256})=>({file,sourceSha256,patchedSha256}));
}
module.exports=apply;
if(require.main===module)apply();
