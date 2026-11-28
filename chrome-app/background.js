/* Fire Rescue Mobile Command Center V5.6 — Standalone Chrome App Window Launcher (MV3) */
let appWindowId = null;

function openCommandCenterWindow() {
  const url = chrome.runtime.getURL('app/index.html');
  if (appWindowId !== null) {
    chrome.windows.get(appWindowId, (win) => {
      if (!chrome.runtime.lastError && win) {
        chrome.windows.update(appWindowId, { focused: true });
      } else {
        appWindowId = null;
        createAppWindow(url);
      }
    });
  } else {
    createAppWindow(url);
  }
}

function createAppWindow(url) {
  chrome.windows.create(
    {
      url,
      type: 'popup',
      state: 'maximized'
    },
    (win) => {
      if (win && win.id) appWindowId = win.id;
    }
  );
}

chrome.action.onClicked.addListener(() => {
  openCommandCenterWindow();
});

chrome.windows.onRemoved.addListener((winId) => {
  if (winId === appWindowId) appWindowId = null;
});
