/* CLI-only interop for Capacitor6's default tar import with patched tar8. */
'use strict';
require('./patch-local-notifications.cjs')();
const Module=require('node:module');
const originalLoad=Module._load;
Module._load=function(request,parent,isMain){
 const value=originalLoad.call(this,request,parent,isMain);
 if(request==='tar'&&value&&value.default===undefined)return {...value,default:value};
 return value;
};
const entry=require.resolve('@capacitor/cli/bin/capacitor');
process.argv=[process.execPath,entry,'sync','android',...process.argv.slice(2)];
require(entry);
