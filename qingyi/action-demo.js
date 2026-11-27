function enableTabs(section) {
  const tablist = section.querySelector('[role="tablist"]');
  const panels = [...section.querySelectorAll('[data-tab]')];
  const libraryLink = section.querySelector('.library-link');
  const libraryPage = libraryLink.href;
  const tabs = panels.map((panel, index) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = panel.id + '-tab';
    tab.textContent = panel.dataset.tab;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tab.addEventListener('click', () => selectTab(index, true));
    tablist.append(tab);
    return tab;
  });

  function selectTab(index, remember = false) {
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].inert = !selected;
    });
    const panel = panels[index];
    libraryLink.href = libraryPage + '#' + panel.id;
    libraryLink.textContent = '在灵感库查看「' + panel.dataset.tab + '」提示词 →';
    if (remember) {
      const entryURL = new URL(location.href);
      if (panels.some(item => '#' + item.id === entryURL.hash)) entryURL.hash = panel.id;
      history.replaceState({ ...history.state, demoPanel: panel.id }, '', entryURL);
    }
  }

  tablist.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target);
    let next;
    switch (event.key) {
      case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    selectTab(next, true);
    tabs[next].focus();
  });

  const initialId = history.state?.demoPanel || location.hash.slice(1);
  selectTab(Math.max(0, panels.findIndex(panel => panel.id === initialId)));
  tablist.hidden = false;
  window.addEventListener('hashchange', () => {
    const index = panels.findIndex(panel => '#' + panel.id === location.hash);
    if (index >= 0) selectTab(index);
  });
}

if (location.hash === '#inspiration') {
  location.replace(document.querySelector('#inspiration').href);
} else {
  enableTabs(document.querySelector('#demo'));
}
