async function launch(tab) {
  if (!tab.url?.startsWith('https://www.instagram.com/')) {
    await chrome.tabs.create({url:'https://www.instagram.com/'});
    return;
  }
  try {
    await chrome.scripting.executeScript({target:{tabId:tab.id},files:['story.js']});
  } catch {
    await chrome.action.setBadgeText({tabId:tab.id,text:'!'});
    await chrome.action.setTitle({tabId:tab.id,title:'Reload Instagram and click again'});
  }
}
chrome.action.onClicked.addListener(launch);
