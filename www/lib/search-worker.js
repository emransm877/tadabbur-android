'use strict';
importScripts('content-cache.js', 'content-api.js', 'search-core.js');
let currentId = 0, load = null;
self.onmessage = async ({ data }) => {
  currentId = data.id;
  if (data.cancel) return;
  if (!load) load = TadabburSearch.createLoader(fetch.bind(self), data.base);
  await TadabburSearch.search(data, load, result => {
    if (data.id === currentId) self.postMessage({ id: data.id, ...result });
  }, () => data.id === currentId);
};
