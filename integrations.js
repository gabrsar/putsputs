(() => {
  'use strict';
  const containerId = 'GTM-KS38DJ5D';
  const paypalUrl = 'https://www.paypal.com/donate/?hosted_button_id=VHL3RQRFTDFNJ';

  const donate = document.getElementById('donate');
  const local = location.hostname === 'localhost';
  if (/^https:\/\/(?:www\.)?paypal\.(?:com|me)\/[^\s]+$/i.test(paypalUrl)) {
    donate.href = paypalUrl;
    donate.hidden = false;
  } else if (local) {
    donate.setAttribute('aria-disabled', 'true');
    donate.hidden = false;
  }

  if (!['https://putsputs.com', 'https://www.putsputs.com'].includes(location.origin)) return;

  const key = 'putsputs-analytics';
  const notice = document.getElementById('analytics-notice');
  const settings = document.getElementById('analytics-settings');
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  let loaded = false;

  function apply(value) {
    notice.hidden = !!value;
    settings.hidden = !value;
    if (value !== 'yes' && !loaded) return;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent', loaded ? 'update' : 'default', {
      analytics_storage: value === 'yes' ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    if (loaded) {
      if (value !== 'yes') location.reload();
      return;
    }
    loaded = true;
    window.dataLayer.push({'gtm.start': Date.now(), event: 'gtm.js'});
    donate.addEventListener('click', () => {
      if (choice === 'yes') window.dataLayer.push({event: 'donation_click', provider: 'paypal'});
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + containerId;
    document.head.append(script);
  }

  settings.onclick = () => {
    document.getElementById('about-dialog').close();
    notice.hidden = false;
    notice.querySelector('button').focus();
  };
  for (const button of notice.querySelectorAll('button')) {
    button.onclick = () => {
      choice = button.value;
      try { localStorage.setItem(key, choice); } catch {}
      apply(choice);
    };
  }
  apply(choice);
})();
