let host = null;
export const setConfirmHost = (fn) => { host = fn; };

/** Asks "are you sure?" in the app's own window: if (!(await askConfirm({ title, text }))) return; */
export const askConfirm = (options) => (host
  ? new Promise((resolve) => { host({ ...options, resolve }); })
  : Promise.resolve(window.confirm([options.title, options.text].filter(Boolean).join('\n'))));
