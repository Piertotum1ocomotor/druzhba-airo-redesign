/* Presentation adapter. Native blocks, controls, IDs and event boundaries stay in place. */
(() => {
  'use strict';
  const base = '/druzhba-airo-redesign';
  const version = new URL(document.currentScript?.src || location.href).searchParams.get('v') || '';
  const serviceCategories = {
    '/carpets': 977601, '/carpets_stirka': 977601, '/chistka-kovrov': 977601,
    '/himchistka-kovrov': 977601, '/professionalnaya-chistka-kovrov': 977601,
    '/outerwear': 409298, '/outerwear_new': 409298, '/outerwear_vivoz': 409298,
    '/himchistka-verhney-odezhdy': 409298, '/himchistka-verhney-odezhdy-s-vyvozom': 409298,
    '/clothes': 409299, '/footwear': 1005647, '/home': 1005639, '/dom': 1005639,
    '/shtori': 1005639, '/puh-pero': 1005637, '/himchistka-mebeli': 1005641,
  };
  const start = () => {
    document.body.classList.add('airo-theme');
    // Keep the native body zoom for the catalog, and compensate text/targets only in our shell.
    const syncScale = () => {
      const nativeZoom = Number.parseFloat(getComputedStyle(document.body).zoom) || 1;
      const factor = String(1 / nativeZoom);
      if (document.body.style.getPropertyValue('--airo-font-scale') !== factor)
        document.body.style.setProperty('--airo-font-scale', factor);
    };
    syncScale();
    window.addEventListener('resize', syncScale, {passive:true});
    window.addEventListener('resized', syncScale, {passive:true});
    new MutationObserver(syncScale).observe(document.documentElement, {attributes:true,attributeFilter:['style','class']});
    new MutationObserver(syncScale).observe(document.body, {attributes:true,attributeFilter:['style','class']});
    const main = document.querySelector('.container-list');
    if (!main) return;
    const telegramControls = 'a[href*="t.me/" i], a[href*="telegram.me/" i], a[href*="telegram.dog/" i], a[href^="tg:" i], .multi-calc__tg-btn';
    function brandTelegramLink(link) {
      if (link.closest('.airo-qr-link')) return;
      let target;
      try { target = new URL(link.getAttribute('href') || '#', location.href); } catch { return; }
      const host = target.hostname.replace(/^www\./, '');
      if (target.protocol !== 'tg:' && !['t.me', 'telegram.me', 'telegram.dog'].includes(host)
          && !link.matches('.multi-calc__tg-btn')) return;
      const button = link.closest('.component-button');
      const social = link.matches('.social-container') && link.querySelector('.social');
      const holder = button || social || link;
      if (holder.querySelector(':scope > .airo-telegram-mark')) return;

      const mark = document.createElement('img');
      mark.className = 'airo-telegram-mark';
      mark.src = `${base}/assets/telegram-logo.svg`;
      mark.alt = '';
      mark.width = 24;
      mark.height = 24;
      if (button) {
        button.classList.add('airo-telegram-button');
        button.insertBefore(mark, button.querySelector(':scope > .btn-text'));
      } else if (social) {
        social.classList.add('airo-telegram-social');
        social.append(mark);
      } else {
        link.classList.add('airo-telegram-link');
        link.prepend(mark);
      }
    }

    const brandTelegramIn = root => {
      if (root.matches(telegramControls)) brandTelegramLink(root);
      root.querySelectorAll(telegramControls).forEach(brandTelegramLink);
    };
    brandTelegramIn(document.body);
    new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'attributes' && record.target.matches(telegramControls)) brandTelegramLink(record.target);
        for (const node of record.addedNodes) if (node.nodeType === Node.ELEMENT_NODE) brandTelegramIn(node);
      }
    }).observe(document.body, {subtree: true, childList: true, attributes: true, attributeFilter: ['href']});
    let pageCatalog = [];
    const localPath = location.pathname.slice(base.length).replace(/index\.html$/, '').replace(/\/$/, '') || '/';
    const carpetPage = /^\/(?:carpets|carpets_stirka|chistka-kovrov|himchistka-kovrov|professionalnaya-chistka-kovrov)$/.test(localPath);
    const catalogCategory = localPath.startsWith('/outerwear/') ? 409298 : serviceCategories[localPath];
    if (catalogCategory) {
      document.body.dataset.catalogCategory = String(catalogCategory);
      const entry = document.createElement('script');
      entry.type = 'module';
      entry.src = `${base}/_s/druzhba-preview-entry.mjs?v=${encodeURIComponent(version)}`;
      document.head.append(entry);
    }
    const anchor = name => document.getElementById(name) || [...document.querySelectorAll('a[name]')].find(el => el.getAttribute('name') === name);
    const targetFor = name => {
      if (anchor(name)) return {hash:name, element:anchor(name)};
      if (name === 'price' || name === 'catalog') {
        const ownPrice = [...document.querySelectorAll('a[name]')].find(el => /^price(?:-|$)/.test(el.getAttribute('name')));
        if (ownPrice) return {hash:ownPrice.getAttribute('name'), element:ownPrice};
        const catalog = document.querySelector('.dr-catalog-shell');
        if (catalog) { if (!catalog.id) catalog.id='catalog'; return {hash:catalog.id, element:catalog}; }
      }
      return null;
    };
    const anchorFallback = {price:'catalog', catalog:'catalog', reviews:'reviews', delivery:'delivery', map:'map'};
    const normalizeLinks = () => {
      for (const link of main.querySelectorAll('a[href]')) {
        const raw=link.getAttribute('href');
        if (!raw || /^(?:tel:|mailto:|javascript:)/i.test(raw)) continue;
        let url;try {url=new URL(raw,location.href);}catch {continue;}
        if (['xn--80aaclkjaqq8bhmrs6a.xn--p1ai','химчисткадружба.рф'].includes(url.hostname)) {
          link.setAttribute('href',base+url.pathname+url.search+url.hash);url=new URL(link.getAttribute('href'),location.href);
        }
        const name=url.hash.slice(1), path=url.pathname.slice(base.length).replace(/index\.html$/,'').replace(/\/$/,'') || '/';
        if (catalogCategory && anchor('catalog') && url.origin === location.origin
            && (name === 'catalog' || name === 'price') && (path === '/' || path === localPath)
            && link.closest('.airo-navigation') && link.textContent.trim() === 'Цены') {
          link.setAttribute('href', '#catalog');
          continue;
        }
        if (url.origin!==location.origin || path!==localPath || !anchorFallback[name]) continue;
        const target=targetFor(name);
        const href=target ? '#'+target.hash : '/druzhba-airo-redesign/#'+anchorFallback[name];
        if (raw!==href) link.setAttribute('href',href);
      }
    };
    let initialAnchorHandled=false;
    let pendingAnchorName=anchorFallback[location.hash.slice(1)] ? location.hash.slice(1) : null;
    let stableAnchorName=null, anchorUserMoved=false, anchorDeadline=performance.now()+10000, anchorFrame=0;
    for(const event of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(event,()=>{anchorUserMoved=true;},{passive:true});
    const settleAnchor = () => {
      if(!stableAnchorName || anchorUserMoved || performance.now()>anchorDeadline || anchorFrame)return;
      anchorFrame=requestAnimationFrame(()=>{anchorFrame=0;const target=anchor(stableAnchorName);if(!target)return;
        if(location.hash!=='#'+stableAnchorName)history.replaceState(history.state,'',location.pathname+location.search+'#'+stableAnchorName);
        target.scrollIntoView({block:'start'});
      });
    };
    new ResizeObserver(settleAnchor).observe(main);
    const restoreInitialAnchor = () => {
      const name=pendingAnchorName || location.hash.slice(1);
      if (initialAnchorHandled || !anchorFallback[name] || !window.flexbe_cli?.isInited) return;
      if ((catalogCategory || ['/','/order','/techno_order'].includes(localPath)) && ['price','catalog'].includes(name) && !document.querySelector('.dr-catalog-shell')) return;
      const target=targetFor(name);initialAnchorHandled=true;
      if(target){stableAnchorName=target.hash;settleAnchor();}
      else if(localPath!=='/')location.replace('/druzhba-airo-redesign/#'+anchorFallback[name]);
    };
    const installReviews = (block,frame) => {
      block.classList.add('airo-reviews-section');
      if(!anchor('reviews'))block.id='reviews';
      const item=frame.closest('.element-item'),holder=frame.parentElement;
      if(!item || item.classList.contains('airo-review-widget-item'))return;
      item.classList.add('airo-review-widget-item');holder.classList.add('airo-review-frame-holder');
      const stars=document.createElement('div');stars.className='airo-review-stars';stars.setAttribute('aria-hidden','true');
      for(let i=0;i<5;i++){const star=document.createElement('span');star.textContent='★';stars.append(star);}
      holder.before(stars);
      // Keep the real provider widget. A missing/unloaded frame contributes no empty reserved space;
      // the original direct Yandex reviews button remains available in either state.
      let loaded=false, observedDocument=null, contentObserver=null;
      const documentHasContent=doc=>{
        if(!doc?.body)return false;
        const copy=doc.body.cloneNode(true);copy.querySelectorAll('script,style,link,meta').forEach(el=>el.remove());
        return Boolean(copy.textContent.trim() || copy.querySelector('img,picture,video,canvas,svg,iframe,article'));
      };
      const sync=()=>{
        const src=frame.getAttribute('src')||'';let doc=null;
        try{doc=frame.contentDocument;}catch{/* Provider frame may be cross-origin. */}
        if(doc?.documentElement && doc!==observedDocument){
          contentObserver?.disconnect();observedDocument=doc;contentObserver=new MutationObserver(sync);
          contentObserver.observe(doc.documentElement,{childList:true,subtree:true,characterData:true});
        }
        const srcdoc=frame.getAttribute('srcdoc');
        const inlineContent=documentHasContent(doc) || Boolean(srcdoc && documentHasContent(new DOMParser().parseFromString(srcdoc,'text/html')));
        item.classList.toggle('airo-review-has-widget',inlineContent || (loaded && src!=='' && src!=='about:blank'));
      };
      frame.addEventListener('load',()=>{loaded=true;sync();});frame.addEventListener('error',()=>{loaded=false;sync();});
      new MutationObserver(()=>{loaded=false;sync();}).observe(frame,{attributes:true,attributeFilter:['src','srcdoc']});sync();
    };
    const installPageLinks = () => {
      if(!pageCatalog.length)return;
      for(const footer of main.querySelectorAll('.airo-footer')){
        const hiddenOn = footer.getAttribute('data-hidden');
        if (hiddenOn === 'desktop' || hiddenOn === 'mobile') {
          const wrapper = footer.parentElement?.closest(`[data-hidden="${hiddenOn === 'desktop' ? 'mobile' : 'desktop'}"]`);
          if (wrapper && main.contains(wrapper)) wrapper.after(footer);
        }
        if(footer.querySelector('.airo-all-pages'))continue;
        const group=document.createElement('details');group.className='airo-all-pages';
        const summary=document.createElement('summary');summary.textContent='Страницы химчистки';const ul=document.createElement('ul');
        for(const page of pageCatalog.filter(page=>page.path!=='/checkout/')){const li=document.createElement('li'),a=document.createElement('a');a.href=base+page.path;a.textContent=page.label;li.append(a);ul.append(li);}
        group.append(summary,ul);footer.append(group);
        for(const menu of footer.querySelectorAll('.component-menu'))if(menu.textContent.trim().startsWith('Страницы химчистки'))menu.closest('.element-item')?.classList.add('airo-native-pages-menu');
      }
    };

    const installCatalogPageLinks = () => {
      if (localPath !== '/order' || !pageCatalog.length) return;
      const catalog = main.querySelector('.dr-catalog-shell');
      if (!catalog || catalog.querySelector('.airo-catalog-page-links')) return;
      const products = catalog.querySelector('[data-b-id="PRODUCTS"]');
      if (!products) return;
      const pagesByCategory = new Map();
      for (const page of pageCatalog) {
        const nested = page.path.match(/^(\/[a-z0-9-]+)\/[a-z0-9-]+\/?$/u);
        const category = page.catalogCategory || (nested && serviceCategories[nested[1]]);
        if (!category) continue;
        const pages = pagesByCategory.get(category) || [];
        pages.push(page);
        pagesByCategory.set(category, pages);
      }
      if (!pagesByCategory.size) return;

      const section = document.createElement('section');
      section.className = 'airo-catalog-page-links';
      section.setAttribute('aria-label', 'Страницы услуг');
      section.innerHTML = `
        <div class="airo-catalog-page-links-row">
          <button type="button" aria-label="Предыдущие страницы" aria-controls="catalog-service-pages" data-previous disabled><span aria-hidden="true">‹</span></button>
          <ul id="catalog-service-pages"></ul>
          <button type="button" aria-label="Следующие страницы" aria-controls="catalog-service-pages" data-next disabled><span aria-hidden="true">›</span></button>
        </div>`;
      const list = section.querySelector('ul');
      const row = list.parentElement;
      const previous = section.querySelector('[data-previous]');
      const next = section.querySelector('[data-next]');
      const updateControls = () => {
        section.classList.toggle('airo-page-links-fit', list.scrollWidth <= row.clientWidth + 1);
        previous.disabled = list.scrollLeft < 2;
        next.disabled = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
      };
      const scrollLinks = direction => {
        const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
        list.scrollBy({left: direction * list.clientWidth, behavior});
      };
      previous.addEventListener('click', () => scrollLinks(-1));
      next.addEventListener('click', () => scrollLinks(1));
      list.addEventListener('scroll', updateControls, {passive:true});
      let shownCategory;
      const updateVisibility = () => {
        const active = products.querySelector('[role="tabpanel"][data-tab-uid]:not([hidden])');
        const category = Number(active?.dataset.tabUid);
        const pages = pagesByCategory.get(category);
        section.hidden = !pages || products.classList.contains('dr-catalog-native-hidden');
        if (section.hidden) return;
        if (shownCategory !== category) {
          shownCategory = category;
          list.replaceChildren(...pages.map(page => {
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.href = base + page.path;
            link.textContent = page.catalogLabel || page.label.replace(/\s+в Екатеринбурге$/u, '');
            item.append(link);
            return item;
          }));
          list.scrollLeft = 0;
        }
        updateControls();
      };
      const observer = new MutationObserver(updateVisibility);
      observer.observe(products, {subtree:true, childList:true, attributes:true, attributeFilter:['hidden','class']});
      catalog.append(section);
      new ResizeObserver(updateControls).observe(list);
      updateVisibility();
    };

    // Responsive copies keep their own native forms and action IDs, but share one hero role.
    const promoteHeading = node => {
      if(!node || node.tagName==='H1')return node;
      const heading=document.createElement('h1');
      for(const attr of node.attributes)heading.setAttribute(attr.name,attr.value);
      while(node.firstChild)heading.append(node.firstChild);
      node.replaceWith(heading);return heading;
    };
    const headingText=node=>{const copy=node?.cloneNode(true);if(!copy)return '';copy.querySelectorAll('br').forEach(br=>br.replaceWith(' '));return copy.textContent.replace(/\s+/g,' ').trim();};
    const strokes = {
      shield: 'M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10Z M9 12l2 2 4-4',
      check: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z M8 12l2.5 2.5L16 9',
      truck: 'M3 5h12v12H3z M15 10h3l3 3v4h-6 M6 17a2 2 0 1 0 4 0 M16 17a2 2 0 1 0 4 0',
      chat: 'M20 11a7.5 7.5 0 0 1-7.5 7.5H5l1.5-3A7.5 7.5 0 1 1 20 11Z M8 11h9 M8 14h6',
      camera: 'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    };
    function lineIcon(kind) {
      const item = document.createElement('span');
      item.className = 'component-icon airo-line-icon';
      item.setAttribute('aria-hidden', 'true');
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      const path = document.createElementNS(ns, 'path');
      svg.setAttribute('viewBox', '0 0 24 24');
      path.setAttribute('d', strokes[kind]);
      svg.append(path);
      item.append(svg);
      return item;
    }

    function unifyHeroIcons(block) {
      for (const slot of block.querySelectorAll('.airo-hero-icon-slot')) {
        if (slot.querySelector('[data-img-url*="/shield.svg"]')) slot.replaceChildren(lineIcon('shield'));
      }
      for (const original of block.querySelectorAll('.component-icon[data-img-url]:not(.btn-icon)')) {
        const asset = original.dataset.imgUrl;
        const kind = /shield|verified-user/.test(asset) ? 'shield'
          : /circle-chevron-down|verified-outlined|check-outlined/.test(asset) ? 'check'
          : /\/truck\.svg/.test(asset) ? 'truck' : null;
        if (kind) original.replaceWith(lineIcon(kind));
      }
    }

    const heroBlocks=[...main.querySelectorAll('[data-b-id="BUNDLE"]')];
    let canonicalHero=heroBlocks.find(block=>block.querySelector('h1'));
    if(!canonicalHero && localPath==='/company'){
      canonicalHero=heroBlocks[0];promoteHeading(canonicalHero?.querySelector('.text-style-title'));
    }
    if(canonicalHero?.getAttribute('data-hidden')==='mobile'){
      const text=headingText(canonicalHero.querySelector('h1'));
      const twin=heroBlocks.find(block=>block.getAttribute('data-hidden')==='desktop' && [...block.querySelectorAll('.text-style-title,.text-style-h1')].some(el=>headingText(el)===text));
      if(twin){
        const title=[...twin.querySelectorAll('.text-style-title,.text-style-h1')].find(el=>headingText(el)===text);
        promoteHeading(title);canonicalHero.dataset.airoHeroVariant='desktop';twin.dataset.airoHeroVariant='mobile';
      }else{
        canonicalHero.removeAttribute('data-hidden');canonicalHero.classList.add('airo-responsive-canonical');
        // The old company2 mobile copy is a different service; keep its source, not its visible duplicate.
        if(localPath==='/company2')heroBlocks.filter(block=>block.getAttribute('data-hidden')==='desktop' && block.dataset.id==='901939').forEach(block=>block.classList.add('airo-legacy-hero'));
      }
    }

    const qrImages = {
      '/company': '18856798',
      '/price': '18856850',
      '/puh-pero': '49747237',
    };
    function normalizeContactPanel(block) {
      const imageId = qrImages[localPath];
      if (!imageId) return;
      const qr = block.querySelector(`.component-image[data-img-id="${imageId}"]`);
      const link = block.querySelector('.component-button a[href*="whatsapp.com/"], .component-button a[href*="t.me/"]');
      const zone = link?.closest('.content-zone');
      const mediaItem = qr?.closest('.element-item');
      if (!zone || zone.querySelector('form, h1') || (!mediaItem && block.dataset.airoHeroVariant !== 'mobile')) return;
      block.classList.add('airo-hero-has-qr');
      if (mediaItem) {
        const messenger = localPath === '/puh-pero' ? 'Telegram' : 'WhatsApp';
        if (!zone.contains(mediaItem)) link.closest('.element-item').before(mediaItem);
        mediaItem.classList.add('airo-qr-media-item');
        qr.classList.add('airo-qr-image');
        qr.querySelector('img')?.setAttribute('alt', `QR-код для заказа через ${messenger}`);
        if (!qr.closest('a')) {
          const qrLink = document.createElement('a');
          qrLink.className = 'airo-qr-link';
          qrLink.href = link.href;
          qrLink.target = '_blank';
          qrLink.rel = 'noopener';
          qrLink.setAttribute('aria-label', `Открыть ${messenger}`);
          qr.before(qrLink);
          qrLink.append(qr);
        }
      }
      const aside = document.createElement('aside');
      aside.className = 'airo-hero-qr';
      aside.append(zone);
      block.append(aside);
    }

    const normalizeHero = block => {
      if(block.dataset.airoHeroFlow)return;
      block.dataset.airoHeroFlow='true';
      const heading = block.querySelector('h1');
      if (carpetPage && heading) {
        block.classList.add('airo-carpet-hero');
        const text = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
        while (text.nextNode()) {
          const node = text.currentNode;
          node.data = node.data.replace(/(^|\s)в\s+Екатеринбурге/gu, '$1в\u00a0Екатеринбурге');
        }
      }
      if (localPath === '/himchistka-kovrov') {
        const copy = block.querySelector('[data-id="992416"] .element-text');
        if (copy) {
          const list = document.createElement('ul');
          list.className = 'airo-carpet-checklist';
          for (const node of copy.childNodes) {
            const value = node.textContent.trim();
            if (!value) continue;
            const item = document.createElement('li');
            item.append(lineIcon('check'), value);
            list.append(item);
          }
          copy.replaceChildren(list);
        }
      }
      const textileLead = 'Почистим от пятен и пыли,';
      const copy = localPath === '/home' ? headingText(heading) : '';
      if (copy.startsWith(textileLead)) {
        const lead = document.createElement('span');
        lead.className = 'airo-hero-lead';
        lead.textContent = textileLead;
        heading.replaceChildren(lead, ' ' + copy.slice(textileLead.length).trim());
        block.classList.add('airo-textile-hero');
      }
      const inlineForm=block.querySelector('form.inline.fields-count-1');
      if(inlineForm){
        block.classList.add('airo-hero-form');inlineForm.classList.add('airo-hero-inline-form');
        for(const link of block.querySelectorAll('a[href*="t.me/"]')){const zone=link.closest('.content-zone');if(zone && !zone.querySelector('form,h1'))zone.classList.add('airo-hero-contact-zone');}
        normalizeContactPanel(block);
      }

      for(const box of block.querySelectorAll('.elements-list--container')){
        const icons=[...box.children].filter(item=>item.matches('.element-item') && item.querySelector('.component-icon') && !item.querySelector('.element-text'));
        const texts=[...box.children].filter(item=>item.matches('.element-item') && item.querySelector('.element-text'));
        if(!icons.length || !texts.length || box.querySelector(':scope>.airo-hero-icon-slot'))continue;
        box.classList.add('airo-hero-free-badge');
        const slot=document.createElement('div');slot.className='airo-hero-icon-slot';
        for(const item of icons)slot.append(item);
        box.insertBefore(slot,box.firstChild);
        const copy=document.createElement('div');copy.className='airo-hero-badge-copy';
        for(const item of texts){
          // Keep the existing copy/link nodes, without native absolute autoheight wrappers.
          for(const text of [...item.querySelectorAll('.element-text')])copy.append(text);
          item.remove();
        }
        slot.after(copy);
      }
      const media=[...block.querySelectorAll('.element-item[data-e-id="media01"]')].filter(item=>item.querySelector('.component-image') && !item.querySelector('.element-text,.component-button') && !item.closest('.airo-hero-qr'));
      if(!media.length && /^(?:\/carpets|\/carpets_stirka|\/chistka-kovrov|\/himchistka-kovrov|\/professionalnaya-chistka-kovrov)$/.test(localPath)){
        const subject=document.createElement('div');subject.className='airo-subject-media';subject.setAttribute('aria-hidden','true');
        const image=document.createElement('img');image.className='airo-subject-image';image.src=base+'/img/51101363.webp';image.alt='';image.width=1536;image.height=1024;subject.append(image);media.push(subject);
      }
      const art=block.querySelector('.airo-garments');if(art)media.push(art);
      if(media.length){
        const slot=document.createElement('div');slot.className='airo-hero-media';
        for(const item of media){item.classList.add('airo-hero-media-item');slot.append(item);}
        for(const item of block.querySelectorAll('.element-item--free[data-e-id="figure"]')){item.classList.add('airo-hero-decoration');item.setAttribute('aria-hidden','true');slot.prepend(item);}
        block.append(slot);block.classList.add('airo-hero-has-media');
        for(const area of block.querySelectorAll('.free-area'))if(!area.querySelector('.element-text,.component-button,.component-image'))area.classList.add('airo-empty-media-area');
      }
      for(const badge of block.querySelectorAll('.element-content.flow-row'))if(badge.querySelector('.component-icon') && badge.querySelector('.element-text-wrap'))badge.classList.add('airo-hero-badge');
      unifyHeroIcons(block);
    };
    function normalizeShoeSteps(block) {
      if (block.classList.contains('airo-shoe-steps')) return;
      block.classList.add('airo-shoe-steps');
      const icons = ['chat', 'truck', 'camera', 'truck'];
      for (const [index, card] of [...block.querySelectorAll('.flexbe-card')].entries()) {
        const original = card.querySelector('.component-icon');
        if (original && icons[index]) original.replaceWith(lineIcon(icons[index]));
      }
    }

    function normalizeCarpetResults(block) {
      const gallery = block.querySelector('.flexbe-cards-slider:has(.state-container)');
      if (!gallery || block.classList.contains('airo-carpet-results')) return;
      block.classList.add('airo-carpet-results');
      for (const image of gallery.querySelectorAll('.state-container img[data-src]')) {
        image.loading = 'lazy';
        if (!image.getAttribute('src')) image.src = image.dataset.src;
      }
    }

    const annotate = () => {
    const blocks = [...main.querySelectorAll('[data-b-id="BUNDLE"], [data-b-id="FOOTER"]')];
    for (const block of blocks) {
      if (block.querySelector('.custom-category-filter') || block.classList.contains('dr-catalog-shell') || block.classList.contains('airo-legacy-hero')) continue;
      block.classList.add('airo-section');
      if (block.matches('footer')) block.classList.add('airo-footer');
      if (block.querySelector('h1')) block.classList.add('airo-hero');
      if ((localPath === '/rabota-dostavka' && block.dataset.id === '825963')
          || (localPath === '/delivery_order' && block.dataset.id === '769335577')) {
        block.classList.add('airo-service-form');
        block.querySelector('form.component-form')?.closest('.content-zone')?.classList.add('airo-service-form-panel');
        if (localPath === '/delivery_order') block.classList.add('airo-delivery-form');
        else block.querySelector('.form-submit .component-button:has(.btn-icon)')?.classList.add('airo-contact-button');
      }
      if ((localPath === '/' && block.dataset.id === '587444')
          || (localPath === '/outerwear' && block.dataset.id === '652875')) {
        block.classList.add('airo-mobile-steps');
      }
      if ((localPath === '/company' || localPath === '/price') && block.classList.contains('airo-hero')) {
        for (const button of block.querySelectorAll('.component-button:has(.btn-icon)')) {
          const label = button.querySelector('.btn-text')?.textContent.trim() || '';
          if (/^(?:Заказать звонок|Перейти в WhatsApp)$/iu.test(label)) button.classList.add('airo-contact-button');
        }
      }
      if (block.querySelector('.flexbe-cards')) block.classList.add('airo-cards-section');
      if (block.querySelector('[data-component="form"]')) block.classList.add('airo-form-section');
      if (block.querySelector('[data-component="map"]')) block.classList.add('airo-map-section');
      const cards=[...block.querySelectorAll('.flexbe-card')];
      for (const item of cards) item.classList.add('airo-card');
      const heading=[...block.querySelectorAll('h2,.container-section-title,.text-style-title')].map(el=>el.textContent).join(' ');
      const textCards=cards.length===4 && cards.every(card=>!card.querySelector('.component-image,.component-icon,.spoiler-list,.component-map,.component-button'));
      if(cards.length && (/почему.*выбира|преимущества/i.test(heading) || textCards))block.classList.add('airo-benefits');
      if(block.querySelector('.spoiler-list[data-type="price"],.dr-price-button') || (cards.length && /цены|услуги и цены/i.test(heading)))block.classList.add('airo-price-section');
      if(localPath==='/himchistka-mebeli' && block.classList.contains('airo-price-section'))block.classList.add('airo-furniture-prices');
      if(localPath==='/footwear' && block.classList.contains('airo-price-section'))block.classList.add('airo-footwear-prices');
      if(block.querySelector('.multi-calc'))block.classList.add('airo-calculator-section');
      if(/как проходит.*(?:чистка|стирка) ковра/i.test(heading)){
        if (carpetPage) {
          block.classList.add('airo-carpet-steps');
          for (const note of block.querySelectorAll('.container-section-footer .element-text')) {
            if (/^Средний срок выполнения\s+\d+\s*[-–]\s*\d+\s+дней/u.test(note.textContent.trim())) note.classList.add('airo-turnaround');
          }
        }
        for(const item of [...block.querySelectorAll('.element-item--free[data-e-id="button01"]')]){
          if(!item.querySelector('.component-button'))continue;
          const area=block.querySelector(':scope>.main-area');if(!area)continue;
          let footer=area.querySelector(':scope>.airo-section-actions');
          if(!footer){footer=document.createElement('div');footer.className='airo-section-actions';area.append(footer);}
          item.classList.remove('element-item--free','element-item--explicit-sizing');item.classList.add('element-item--static','airo-flow-action');
          const content=item.querySelector(':scope>.element-content');
          content?.classList.remove('element-content--free','element-content--explicit-sizing');
          content?.classList.add('element-content--static');footer.append(item);
        }
      }
      if(block.dataset.id==='881794073')block.classList.add('airo-brand-banner');
      if (localPath === '/clothes' && block.querySelector('.element-text--price')) block.classList.add('airo-clothing-prices');
      if (localPath === '/footwear' && block.dataset.id === '587444') normalizeShoeSteps(block);
      if (carpetPage) normalizeCarpetResults(block);
      if(block.classList.contains('airo-hero')){
        normalizeHero(block);
        if(localPath==='/footwear')block.classList.add('airo-hero-subject-blend');
        if(localPath==='/himchistka-mebeli')block.classList.add('airo-hero-subject-alpha');
      }
      if(localPath==='/footwear'){
        if(block.classList.contains('airo-footwear-prices')){
          const subjects={'707691010':'52316197','676040984':'52331527','936465499':'52331423','686735714':'52331411','814249130':'52331543','192390371':'52331785'};
          for(const card of cards){const id=subjects[card.dataset.id];if(!id || card.querySelector(':scope>.airo-price-cutout'))continue;
            const image=document.createElement('img');image.className='airo-price-cutout';image.src=base+'/img/'+id+'.webp';image.alt='';image.width=1100;image.height=1100;image.setAttribute('aria-hidden','true');card.prepend(image);
          }
        }
        if(block.querySelector('.state-container'))block.classList.add('airo-footwear-gallery');
        for(const image of block.querySelectorAll('.airo-card>.bg-fill[data-type="image"]'))image.classList.add('airo-subject-background');
      }
      if(cards.length===4 && cards.every(card=>card.querySelector('.component-icon') && !card.querySelector('.component-image')))block.classList.add('airo-icon-grid');
      if(block.dataset.id==='512997490'){
        block.classList.add('airo-icon-grid','airo-icon-zones');
        for(const zone of block.querySelectorAll('.content-zone[data-component="backgroundElement"]'))zone.classList.add('airo-icon-cell');
      }
      const reviewFrame=block.querySelector('#myReviews__block-widget');if(reviewFrame)installReviews(block,reviewFrame);
    }
    };
    annotate();
    if (localPath === '/') {
      const hero=main.querySelector('.airo-hero');
      const heading=hero?.querySelector('h1');
      if(heading) {
        const first=[...heading.childNodes].find(node=>node.nodeType===Node.TEXT_NODE && node.textContent.includes('Бережная химчистка'));
        if(first){const span=document.createElement('span');span.className='airo-hero-accent';span.textContent=first.textContent;first.replaceWith(span);}
      }
      if(hero && !hero.querySelector('.airo-garments')) {
        hero.classList.add('airo-home-hero');
        const art=document.createElement('div');art.className='airo-garments';art.setAttribute('aria-hidden','true');
        art.innerHTML='<img src="/druzhba-airo-redesign/img/52307435.webp" alt="" width="360" height="500"><img src="/druzhba-airo-redesign/img/52309897.webp" alt="" width="300" height="360">';hero.append(art);delete hero.dataset.airoHeroFlow;normalizeHero(hero);
      }
    }
    const nativeHeader = main.querySelector('[data-b-id="HEADER"]') || main.querySelector('.header-area');
    if (nativeHeader && !document.querySelector('.airo-header')) {
      const header = document.createElement('header');
      header.className = 'airo-header';
      const logo = nativeHeader.querySelector('.component-logo img');
      const logoPath = logo?.getAttribute('data-lazy-src')?.replace('%optimalWidth%', '252') || '/druzhba-airo-redesign/img/53934751.png';
      const phone = nativeHeader.querySelector('a[href^="tel:"]');
      const phoneHref = phone?.getAttribute('href') || '';
      const phoneLabel = phone?.textContent.trim() || phone?.closest('.element-content')?.querySelector('.element-text')?.textContent.trim() || phoneHref.replace('tel:', '');
      header.innerHTML = `<a class="airo-logo" href="/druzhba-airo-redesign/" aria-label="Химчистка Дружба — главная"><img src="${logoPath}" alt="Дружба" width="160" height="49"></a><div class="airo-header-right"><span class="airo-city">Екатеринбург</span><a class="airo-phone" href="${phoneHref}">${phoneLabel}</a><button class="airo-menu-toggle" aria-expanded="false" aria-controls="airo-navigation" aria-label="Открыть меню"><span></span><span></span></button></div>`;
      const nav = document.createElement('nav');nav.id = 'airo-navigation';nav.className = 'airo-navigation';nav.setAttribute('aria-label','Основная навигация');
      const sourceNav = nativeHeader.querySelector('.component-menu-list--root');
      if (sourceNav) {
        const list=sourceNav.cloneNode(true);
        for (const el of [list,...list.querySelectorAll('*')]) {el.removeAttribute('class');el.removeAttribute('style');}
        list.querySelectorAll('svg').forEach(el=>el.remove());
        for (const folder of list.querySelectorAll('li')) {
          if (!list.contains(folder)) continue;
          const nested = [...folder.children].find(el=>el.tagName==='UL');
          const a = [...folder.children].find(el=>el.tagName==='A');
          if(nested && a && !a.hasAttribute('href')) {
            if (a.textContent.trim() === 'Верхняя одежда') {
              a.href = `${base}/outerwear/`;
              nested.remove();
              continue;
            }
            const details=document.createElement('details'),summary=document.createElement('summary');
            summary.textContent=a.textContent.trim();details.append(summary,nested);a.replaceWith(details);
          }
        }
        nav.append(list);
      }
      header.append(nav);main.prepend(header);nativeHeader.classList.add('airo-native-header');
      const toggle=header.querySelector('.airo-menu-toggle');
      const close=()=>{header.classList.remove('is-menu-open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Открыть меню');};
      toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';header.classList.toggle('is-menu-open',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');});
      header.addEventListener('keydown',event=>{if(event.key==='Escape'){close();toggle.focus();}});
      nav.addEventListener('click',event=>{if(event.target.closest('a[href]'))close();});
      document.addEventListener('click',event=>{if(!header.contains(event.target))close();});
    }
    // Catalog hydration may move the native PRODUCTS block into its filter shell.
    const protect=()=>{for(const header of main.querySelectorAll('[data-b-id="HEADER"],.header-area'))header.classList.add('airo-native-header');annotate();document.querySelectorAll('.dr-catalog-shell').forEach(el=>el.classList.remove('airo-section','airo-cards-section'));installPageLinks();installCatalogPageLinks();normalizeLinks();restoreInitialAnchor();};
    protect();new MutationObserver(protect).observe(main,{childList:true,subtree:true});
    fetch('/druzhba-airo-redesign/_s/druzhba-pages.json?v='+encodeURIComponent(version),{cache:'no-store'}).then(response=>response.ok?response.json():[]).then(pages=>{pageCatalog=pages;protect();}).catch(()=>{});
    window.addEventListener('hashchange',()=>{
      const name=location.hash.slice(1);
      if(anchorFallback[name]){pendingAnchorName=name;initialAnchorHandled=false;anchorUserMoved=false;anchorDeadline=performance.now()+10000;restoreInitialAnchor();}
    });
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
