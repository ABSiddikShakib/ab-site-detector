/* AB Site Detector - original fingerprint detector.
   Signals are public page evidence only: HTML, asset URLs, meta tags,
   cookies visible to the page, response headers and page globals. */
(function (root) {
  'use strict';

  var CATEGORY_ORDER = [
    'CMS', 'Ecommerce', 'LMS / Membership', 'Page Builder', 'WordPress Theme', 'WordPress Plugin',
    'JavaScript Framework', 'JavaScript Library', 'CSS Framework', 'UI / Icons',
    'Analytics', 'Tag Manager', 'Advertising', 'A/B Testing', 'Error Monitoring',
    'Marketing', 'CRM', 'Reviews', 'Forms / Booking', 'Live Chat', 'Payment',
    'SEO', 'Search', 'Maps / Video', 'Auth', 'Database / Backend',
    'Cache / Performance', 'Image Optimization', 'Push Notifications', 'Security',
    'Hosting / CDN', 'Web Server', 'Programming Language', 'Fonts', 'Miscellaneous'
  ];

  /* Extra fingerprint table: [name, category, confidence, [patterns]].
     Patterns are matched against public HTML + asset URLs. Original rules. */
  var EXTRA_RULES = [
    ['TYPO3','CMS',94,['typo3temp','/typo3/']],['Craft CMS','CMS',92,['craftcms','cpresources']],
    ['Statamic','CMS',92,['statamic']],['Kirby','CMS',90,['kirby-cms','/kirby/']],
    ['Grav','CMS',90,['getgrav','/user/themes/']],['ProcessWire','CMS',90,['processwire','/wire/']],
    ['Concrete CMS','CMS',90,['concrete5','/concrete/']],['Umbraco','CMS',90,['umbraco']],
    ['Adobe Experience Manager','CMS',92,['/etc.clientlibs/','adobe experience manager']],
    ['Contentful','CMS',92,['contentful.com','ctfassets.net']],['Sanity','CMS',92,['sanity.io','cdn.sanity.io']],
    ['Strapi','CMS',90,['strapi.io']],['Directus','CMS',90,['directus.io']],
    ['Docusaurus','CMS',94,['docusaurus']],['MkDocs','CMS',90,['mkdocs']],
    ['Ecwid','Ecommerce',94,['ecwid.com','app.ecwid.com']],['Snipcart','Ecommerce',94,['snipcart.com','cdn.snipcart.com']],
    ['Lemon Squeezy','Ecommerce',94,['lemonsqueezy.com']],['Gumroad','Ecommerce',94,['gumroad.com']],
    ['Paddle','Ecommerce',93,['paddle.com','cdn.paddle.com']],['Shift4Shop','Ecommerce',90,['shift4shop']],
    ['LearnDash','LMS / Membership',95,['learndash','sfwd-']],['LifterLMS','LMS / Membership',95,['lifterlms']],
    ['Tutor LMS','LMS / Membership',95,['tutor-lms','tutorlms']],['MemberPress','LMS / Membership',95,['memberpress']],
    ['Paid Memberships Pro','LMS / Membership',94,['paid-memberships-pro','pmpro']],
    ['FluentCRM','Marketing',94,['fluent-crm','fluentcrm']],['Groundhogg','Marketing',92,['groundhogg']],
    ['Ember.js','JavaScript Framework',92,['ember.js','ember.debug','ember-application']],
    ['Backbone.js','JavaScript Framework',90,['backbone.js','backbone.min']],
    ['Alpine.js','JavaScript Framework',88,['alpinejs','cdn.jsdelivr.net/npm/alpinejs']],
    ['htmx','JavaScript Library',92,['htmx.org','unpkg.com/htmx']],
    ['Preact','JavaScript Framework',90,['preact']],['Lit','JavaScript Framework',88,['lit-element','lit-html']],
    ['Gatsby','JavaScript Framework',95,['___gatsby','gatsby-']],['Remix','JavaScript Framework',92,['__remixcontext','remix-run']],
    ['Laravel Livewire','JavaScript Framework',94,['livewire.js','wire:model','livewire/livewire']],
    ['Ruby on Rails','JavaScript Framework',88,['rails-ujs','data-turbo','turbolinks']],
    ['Blazor','JavaScript Framework',94,['blazor.webassembly','_framework/blazor']],
    ['Lodash','JavaScript Library',92,['lodash']],['Underscore.js','JavaScript Library',90,['underscore.js','underscore.min']],
    ['Axios','JavaScript Library',90,['axios.min','axios/dist']],['Moment.js','JavaScript Library',90,['moment.min','moment.js']],
    ['Day.js','JavaScript Library',90,['dayjs']],['Three.js','JavaScript Library',94,['three.min.js','three.module']],
    ['D3.js','JavaScript Library',92,['d3.min.js','d3.v7','d3.v6']],['Chart.js','JavaScript Library',93,['chart.js','chart.umd']],
    ['GSAP ScrollTrigger','JavaScript Library',92,['scrolltrigger']],['Lottie','JavaScript Library',92,['lottie-player','bodymovin']],
    ['Owl Carousel','JavaScript Library',92,['owl.carousel']],['Slick Slider','JavaScript Library',92,['slick.min','slick.css']],
    ['Isotope','JavaScript Library',90,['isotope.pkgd']],['AOS','JavaScript Library',90,['aos.js','data-aos=']],
    ['Video.js','Maps / Video',93,['video.js','vjs-']],['Plyr','Maps / Video',92,['plyr.io','plyr.min']],
    ['YouTube Embed','Maps / Video',95,['youtube.com/embed','youtube-nocookie.com/embed']],
    ['Vimeo Embed','Maps / Video',95,['player.vimeo.com']],['Google Maps','Maps / Video',95,['maps.googleapis.com/maps']],
    ['Mapbox','Maps / Video',94,['api.mapbox.com','mapbox-gl']],['Leaflet','Maps / Video',93,['leaflet.js','leaflet.css']],
    ['Bulma','CSS Framework',92,['bulma.min.css','bulma.css']],['Foundation','CSS Framework',90,['foundation.min.css']],
    ['UIkit','CSS Framework',92,['uikit.min','getuikit']],['Semantic UI','CSS Framework',90,['semantic.min.css']],
    ['Material UI','CSS Framework',88,['mui-','material-ui']],['Ant Design','CSS Framework',88,['ant-design','antd']],
    ['Font Awesome','UI / Icons',95,['fontawesome','font-awesome']],['Material Icons','UI / Icons',93,['material-icons','material+icons']],
    ['Bootstrap Icons','UI / Icons',92,['bootstrap-icons']],
    ['Adobe Analytics','Analytics',93,['omtrdc.net','adobedtm.com','s_code.js']],
    ['Mixpanel','Analytics',94,['mixpanel.com','cdn.mxpnl.com']],['Amplitude','Analytics',94,['amplitude.com','cdn.amplitude.com']],
    ['Segment','Analytics',94,['cdn.segment.com']],['Heap','Analytics',92,['heapanalytics.com']],
    ['FullStory','Analytics',93,['fullstory.com','edge.fullstory.com']],['LogRocket','Analytics',93,['logrocket.io','cdn.logrocket']],
    ['PostHog','Analytics',94,['posthog.com','app.posthog.com']],['Fathom Analytics','Analytics',93,['usefathom.com']],
    ['Yandex Metrica','Analytics',93,['mc.yandex.ru']],['Crazy Egg','Analytics',92,['crazyegg.com']],
    ['Mouseflow','Analytics',92,['mouseflow.com']],['Lucky Orange','Analytics',92,['luckyorange.com']],
    ['VWO','A/B Testing',93,['visualwebsiteoptimizer.com','vwo.com']],['Optimizely','A/B Testing',93,['optimizely.com','cdn.optimizely.com']],
    ['Sentry','Error Monitoring',94,['sentry-cdn.com','browser.sentry']],['Bugsnag','Error Monitoring',93,['bugsnag.com']],
    ['New Relic','Error Monitoring',93,['newrelic.com','nr-data.net']],['Datadog','Error Monitoring',92,['datadoghq.com','datadoghq-browser-agent']],
    ['Google AdSense','Advertising',95,['pagead2.googlesyndication.com','adsbygoogle']],
    ['Criteo','Advertising',92,['criteo.com','criteo.net']],['Taboola','Advertising',92,['taboola.com']],
    ['Outbrain','Advertising',92,['outbrain.com']],['Pinterest Tag','Advertising',93,['ct.pinterest.com','pintrk']],
    ['Snapchat Pixel','Advertising',93,['sc-static.net','snaptr']],['Reddit Pixel','Advertising',92,['redditstatic.com','rdt(']],
    ['Microsoft Bing UET','Advertising',93,['bat.bing.com']],
    ['ActiveCampaign','Marketing',93,['activecampaign.com']],['ConvertKit / Kit','Marketing',93,['convertkit.com','kit.com/forms']],
    ['Brevo','Marketing',92,['brevo.com','sendinblue.com']],['Omnisend','Marketing',93,['omnisend.com']],
    ['OptinMonster','Marketing',93,['optinmonster.com']],['Privy','Marketing',92,['privy.com']],
    ['OneSignal','Push Notifications',94,['onesignal.com','cdn.onesignal.com']],
    ['PushEngage','Push Notifications',92,['pushengage.com']],
    ['Trustpilot','Reviews',94,['trustpilot.com','widget.trustpilot.com']],['Yotpo','Reviews',93,['yotpo.com']],
    ['Judge.me','Reviews',93,['judge.me']],['Loox','Reviews',92,['loox.io']],
    ['Stamped.io','Reviews',92,['stamped.io']],['Reviews.io','Reviews',92,['reviews.io']],
    ['Calendly','Forms / Booking',95,['calendly.com']],['Cal.com','Forms / Booking',93,['cal.com/embed','app.cal.com']],
    ['Typeform','Forms / Booking',94,['typeform.com','embed.typeform.com']],['Jotform','Forms / Booking',94,['jotform.com']],
    ['Tally','Forms / Booking',93,['tally.so']],['Google Forms','Forms / Booking',93,['docs.google.com/forms']],
    ['Gravity Forms','Forms / Booking',95,['gravityforms','gform_']],['WPForms','Forms / Booking',95,['wpforms']],
    ['Fluent Forms','Forms / Booking',94,['fluentform']],['Contact Form 7','Forms / Booking',95,['contact-form-7','wpcf7']],
    ['Bookly','Forms / Booking',92,['bookly']],['Amelia Booking','Forms / Booking',92,['ameliabooking']],
    ['LiveChat','Live Chat',93,['livechatinc.com','cdn.livechatinc.com']],['Tidio','Live Chat',94,['tidio.co','code.tidio.co']],
    ['Smartsupp','Live Chat',92,['smartsupp.com']],['Chatra','Live Chat',92,['chatra.io']],
    ['Facebook Messenger Chat','Live Chat',92,['facebook-jssdk','customerchat']],
    ['Gorgias','Live Chat',92,['gorgias.chat','gorgias.com']],['Help Scout','Live Chat',92,['helpscout.net','beacon-v2.helpscout']],
    ['Freshdesk / Freshchat','Live Chat',92,['freshdesk.com','freshchat']],
    ['Braintree','Payment',94,['braintreegateway.com','braintree-web']],['Adyen','Payment',93,['adyen.com','checkoutshopper']],
    ['Mollie','Payment',92,['mollie.com']],['Klarna','Payment',93,['klarna.com','x.klarnacdn.net']],
    ['Afterpay / Clearpay','Payment',92,['afterpay.com','clearpay.co.uk']],
    ['Nagad','Payment',90,['nagad.com.bd']],['aamarPay','Payment',92,['aamarpay.com']],
    ['ShurjoPay','Payment',92,['shurjopayment.com','shurjopay']],['PortWallet','Payment',90,['portwallet.com']],
    ['Algolia','Search',94,['algolia.net','algolianet.com','algoliasearch']],
    ['Typesense','Search',92,['typesense.org','typesense.net']],['Meilisearch','Search',90,['meilisearch']],
    ['FiboSearch','Search',93,['fibosearch','ajax-search-for-woocommerce']],
    ['SearchWP','Search',92,['searchwp']],['Relevanssi','Search',90,['relevanssi']],
    ['Auth0','Auth',94,['auth0.com','cdn.auth0.com']],['Clerk','Auth',93,['clerk.accounts.dev','clerk.com']],
    ['Okta','Auth',92,['okta.com','oktacdn.com']],['Memberstack','Auth',92,['memberstack.com']],
    ['Firebase','Database / Backend',94,['firebaseapp.com','firestore.googleapis.com','firebase.js']],
    ['Supabase','Database / Backend',94,['supabase.co','supabase-js']],
    ['Cloudinary','Image Optimization',94,['res.cloudinary.com']],['Imgix','Image Optimization',93,['imgix.net']],
    ['ShortPixel','Image Optimization',92,['shortpixel']],['Imagify','Image Optimization',92,['imagify']],
    ['Smush','Image Optimization',92,['wp-smush','smush-lazy-load']],['EWWW Image Optimizer','Image Optimization',92,['ewww-image-optimizer']],
    ['Optimole','Image Optimization',92,['optimole','i.optimole.com']],
    ['Akismet','Security',94,['akismet']],['CleanTalk','Security',92,['cleantalk']],
    ['Solid Security / iThemes','Security',93,['ithemes-security','solid-security']],
    ['MalCare','Security',92,['malcare']],['Patchstack','Security',92,['patchstack']],
    ['Jetpack','Miscellaneous',94,['jetpack','wp.com/wp-content/mu-plugins']],
    ['Google Translate Widget','Miscellaneous',90,['translate.google.com/translate_a']],
    ['WPML','Miscellaneous',94,['wpml','sitepress-multilingual']],['Polylang','Miscellaneous',94,['polylang']],
    ['TranslatePress','Miscellaneous',93,['translatepress']],['Weglot','Miscellaneous',93,['weglot.com','cdn.weglot.com']],
    ['Hostinger','Hosting / CDN',88,['hostinger.com','hpanel.hostinger']],
    ['SiteGround','Hosting / CDN',88,['siteground.com']],['Kinsta','Hosting / CDN',90,['kinsta.com','kinstacdn.com']],
    ['WP Engine','Hosting / CDN',90,['wpengine.com','wpenginepowered.com']],
    ['Cloudways','Hosting / CDN',88,['cloudways.com','cloudwaysapps.com']],
    ['GitHub Pages','Hosting / CDN',92,['github.io']],['Firebase Hosting','Hosting / CDN',90,['web.app','firebaseapp.com']],
    ['Render','Hosting / CDN',90,['onrender.com']],['Railway','Hosting / CDN',90,['railway.app','up.railway.app']],
    ['Heroku','Hosting / CDN',90,['herokuapp.com']],['Amazon S3','Hosting / CDN',92,['amazonaws.com','s3.amazonaws.com']],
    ['KeyCDN','Hosting / CDN',92,['kxcdn.com']],['QUIC.cloud','Hosting / CDN',92,['quic.cloud']],
    ['Caddy','Web Server',90,['caddy']],['Apache Tomcat','Web Server',92,['tomcat']],
    ['Gunicorn','Web Server',92,['gunicorn']],['Kestrel','Web Server',92,['kestrel']]
  ];

  var GENERATOR_RULES = [
    ['hugo','Hugo','CMS'],['jekyll','Jekyll','CMS'],['eleventy','Eleventy','CMS'],
    ['docusaurus','Docusaurus','CMS'],['mkdocs','MkDocs','CMS'],['typo3','TYPO3','CMS'],
    ['craft cms','Craft CMS','CMS'],['statamic','Statamic','CMS'],['gatsby','Gatsby','JavaScript Framework'],
    ['astro','Astro','JavaScript Framework'],['nuxt','Nuxt','JavaScript Framework'],
    ['next.js','Next.js','JavaScript Framework'],['blogger','Blogger','CMS'],
    ['wix.com','Wix','CMS'],['squarespace','Squarespace','CMS'],['webflow','Webflow','CMS']
  ];

  function cleanSlug(slug) {
    return String(slug || '')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, function (c) { return c.toUpperCase(); })
      .trim();
  }

  function detect(signals) {
    signals = signals || {};
    var html = String(signals.html || '');
    var lower = html.toLowerCase();
    var scripts = (signals.scripts || []).join('\n').toLowerCase();
    var links = (signals.links || []).join('\n').toLowerCase();
    var assets = scripts + '\n' + links;
    var hay = lower + '\n' + assets;
    var cookies = String(signals.cookies || '').toLowerCase();
    var globals = (signals.globals || []).map(function (g) { return String(g).toLowerCase(); });
    var headers = {};
    Object.keys(signals.headers || {}).forEach(function (k) {
      headers[String(k).toLowerCase()] = String(signals.headers[k]).toLowerCase();
    });
    var generator = String((signals.metas && signals.metas.generator) || '').toLowerCase();

    var found = new Map();
    function add(name, category, confidence, evidence, version) {
      var key = category + '|' + name.toLowerCase();
      var prev = found.get(key);
      if (!prev || confidence > prev.confidence) {
        found.set(key, { name: name, category: category, confidence: confidence, evidence: evidence, version: version || (prev && prev.version) || '' });
      } else if (version && !prev.version) {
        prev.version = version;
      }
    }
    function has() {
      for (var i = 0; i < arguments.length; i++) {
        if (hay.indexOf(arguments[i]) !== -1) return arguments[i];
      }
      return null;
    }
    function hasGlobal() {
      for (var i = 0; i < arguments.length; i++) {
        if (globals.indexOf(arguments[i]) !== -1) return arguments[i];
      }
      return null;
    }
    function rule(name, category, confidence, patterns, evidenceLabel) {
      var hit = has.apply(null, patterns);
      if (hit) add(name, category, confidence, evidenceLabel || hit);
      return !!hit;
    }

    /* ---------- CMS / platforms ---------- */
    var isWordPress = generator.indexOf('wordpress') !== -1 ||
      !!has('/wp-content/', '/wp-includes/', 'wp-json', 'wp-emoji');
    if (isWordPress) add('WordPress', 'CMS', 99, generator || '/wp-content/ asset');
    rule('Shopify', 'CMS', 98, ['cdn.shopify.com', 'shopify.theme', 'myshopify.com']);
    if (hasGlobal('shopify')) add('Shopify', 'CMS', 98, 'window.Shopify');
    rule('Wix', 'CMS', 97, ['static.wixstatic.com', 'wix.com/website', '_wixcssimports']);
    rule('Squarespace', 'CMS', 97, ['squarespace.com', 'static1.squarespace.com', 'squarespace-cdn']);
    rule('Webflow', 'CMS', 97, ['assets.website-files.com', 'webflow.com', 'data-wf-page']);
    rule('Drupal', 'CMS', 95, ['/sites/default/files/', 'drupal.settings', 'data-drupal-']);
    if (generator.indexOf('drupal') !== -1) add('Drupal', 'CMS', 98, 'meta generator');
    rule('Joomla', 'CMS', 95, ['/media/jui/', 'joomla!', '/components/com_']);
    if (generator.indexOf('joomla') !== -1) add('Joomla', 'CMS', 98, 'meta generator');
    rule('Ghost', 'CMS', 95, ['ghost.io', '/ghost/api/']);
    if (generator.indexOf('ghost') !== -1) add('Ghost', 'CMS', 98, 'meta generator');
    rule('Framer', 'CMS', 95, ['framerusercontent.com', 'framer.com']);
    rule('Blogger', 'CMS', 95, ['blogger.com', 'blogspot.com', 'www.blogger.com']);
    rule('HubSpot CMS', 'CMS', 92, ['hs-scripts.com', 'hubspot.com/cos', 'hsforms']);

    /* ---------- Ecommerce ---------- */
    rule('WooCommerce', 'Ecommerce', 98, ['/plugins/woocommerce/', 'woocommerce', 'wc-ajax', 'wc_add_to_cart']);
    rule('Magento / Adobe Commerce', 'Ecommerce', 96, ['/static/version', 'magento_', 'mage/cookies', '/magento/']);
    rule('BigCommerce', 'Ecommerce', 96, ['bigcommerce.com', 'cdn11.bigcommerce.com']);
    rule('OpenCart', 'Ecommerce', 94, ['index.php?route=', 'catalog/view/theme', 'opencart']);
    rule('PrestaShop', 'Ecommerce', 94, ['prestashop', '/modules/ps_']);
    rule('SureCart', 'Ecommerce', 92, ['surecart']);
    rule('Easy Digital Downloads', 'Ecommerce', 92, ['easy-digital-downloads', 'edd_']);

    /* ---------- Page builders ---------- */
    rule('Elementor', 'Page Builder', 98, ['/plugins/elementor/', 'elementor-', 'elementorfrontend']);
    rule('Elementor Pro', 'Page Builder', 98, ['/plugins/elementor-pro/']);
    rule('Divi Builder', 'Page Builder', 96, ['et_pb_', '/themes/divi/', 'divi-builder']);
    rule('WPBakery', 'Page Builder', 95, ['js_composer', 'vc_row', 'wpbakery']);
    rule('Beaver Builder', 'Page Builder', 95, ['fl-builder', 'beaver-builder']);
    rule('Bricks Builder', 'Page Builder', 95, ['bricks-', '/themes/bricks/']);
    rule('Oxygen Builder', 'Page Builder', 94, ['oxygen-', 'ct-section']);
    rule('Gutenberg Blocks', 'Page Builder', 85, ['wp-block-']);
    rule('Crocoblock JetPlugins', 'Page Builder', 92, ['jet-', 'crocoblock']);

    /* ---------- WordPress theme + plugins from asset paths ---------- */
    var themeNames = {
      'hello-elementor': 'Hello Elementor', 'astra': 'Astra', 'generatepress': 'GeneratePress',
      'kadence': 'Kadence', 'oceanwp': 'OceanWP', 'woodmart': 'WoodMart', 'flatsome': 'Flatsome',
      'divi': 'Divi', 'avada': 'Avada', 'xstore': 'XStore', 'martfury': 'Martfury',
      'storefront': 'Storefront', 'twentytwentyfour': 'Twenty Twenty-Four',
      'twentytwentyfive': 'Twenty Twenty-Five', 'blocksy': 'Blocksy', 'neve': 'Neve',
      'bricks': 'Bricks', 'thrive-theme': 'Thrive Theme', 'porto': 'Porto', 'the7': 'The7',
      'generatepress-child': 'GeneratePress Child', 'ryancv': 'RyanCV', 'ryancv-child': 'RyanCV Child',
      'salient': 'Salient', 'betheme': 'Betheme', 'enfold': 'Enfold', 'jupiterx': 'Jupiter X',
      'uncode': 'Uncode', 'bridge': 'Bridge', 'impreza': 'Impreza', 'kalium': 'Kalium',
      'rey': 'Rey', 'basel': 'Basel', 'electro': 'Electro', 'shopkeeper': 'Shopkeeper',
      'sydney': 'Sydney', 'hestia': 'Hestia', 'colibri-wp': 'Colibri WP', 'zakra': 'Zakra',
      'generatepress-premium': 'GeneratePress Premium', 'gp-premium': 'GP Premium'
    };
    var pluginNames = {
      'contact-form-7': 'Contact Form 7', 'wpforms-lite': 'WPForms Lite', 'wpforms': 'WPForms',
      'google-site-kit': 'Google Site Kit', 'hostinger-reach': 'Hostinger Reach',
      'elementor': 'Elementor', 'elementor-pro': 'Elementor Pro', 'woocommerce': 'WooCommerce',
      'wordpress-seo': 'Yoast SEO', 'seo-by-rank-math': 'Rank Math SEO',
      'really-simple-ssl': 'Really Simple SSL', 'updraftplus': 'UpdraftPlus',
      'all-in-one-wp-migration': 'All-in-One WP Migration', 'duplicate-post': 'Yoast Duplicate Post',
      'classic-editor': 'Classic Editor', 'disable-comments': 'Disable Comments',
      'redirection': 'Redirection', 'broken-link-checker': 'Broken Link Checker',
      'tablepress': 'TablePress', 'advanced-custom-fields': 'Advanced Custom Fields',
      'advanced-custom-fields-pro': 'ACF Pro', 'custom-post-type-ui': 'Custom Post Type UI',
      'user-role-editor': 'User Role Editor', 'members': 'Members',
      'wp-mail-smtp': 'WP Mail SMTP', 'fluent-smtp': 'FluentSMTP',
      'cookie-law-info': 'CookieYes', 'complianz-gdpr': 'Complianz',
      'insert-headers-and-footers': 'WPCode', 'code-snippets': 'Code Snippets',
      'file-manager-advanced': 'File Manager Advanced', 'wp-file-manager': 'WP File Manager',
      'loginpress': 'LoginPress', 'limit-login-attempts-reloaded': 'Limit Login Attempts Reloaded',
      'two-factor': 'Two Factor', 'wp-2fa': 'WP 2FA', 'miniorange-2-factor-authentication': 'miniOrange 2FA',
      'jetpack': 'Jetpack', 'akismet': 'Akismet', 'wordfence': 'Wordfence',
      'sucuri-scanner': 'Sucuri Security', 'better-wp-security': 'Solid Security',
      'all-in-one-wp-security-and-firewall': 'All-In-One Security',
      'wps-hide-login': 'WPS Hide Login', 'perfmatters': 'Perfmatters',
      'autoptimize': 'Autoptimize', 'wp-optimize': 'WP-Optimize',
      'litespeed-cache': 'LiteSpeed Cache', 'wp-super-cache': 'WP Super Cache',
      'cache-enabler': 'Cache Enabler', 'hummingbird-performance': 'Hummingbird',
      'smush': 'Smush', 'wp-smushit': 'Smush', 'shortpixel-image-optimiser': 'ShortPixel',
      'imagify': 'Imagify', 'ewww-image-optimizer': 'EWWW Image Optimizer',
      'regenerate-thumbnails': 'Regenerate Thumbnails', 'enable-media-replace': 'Enable Media Replace',
      'ml-slider': 'MetaSlider', 'slider-revolution': 'Slider Revolution',
      'revslider': 'Slider Revolution', 'smart-slider-3': 'Smart Slider 3',
      'essential-addons-for-elementor-lite': 'Essential Addons for Elementor',
      'premium-addons-for-elementor': 'Premium Addons for Elementor',
      'happy-elementor-addons': 'HappyAddons', 'header-footer-elementor': 'Elementor Header & Footer Builder',
      'elementor-header-footer-builder': 'Elementor Header & Footer Builder',
      'jet-elements': 'JetElements', 'jet-menu': 'JetMenu', 'jet-engine': 'JetEngine',
      'crocoblock-wizard': 'Crocoblock Wizard', 'dynamic-content-for-elementor': 'Dynamic Content for Elementor',
      'woocommerce-gateway-stripe': 'WooCommerce Stripe Gateway',
      'woocommerce-paypal-payments': 'WooCommerce PayPal Payments',
      'woo-gutenberg-products-block': 'WooCommerce Blocks',
      'woocommerce-blocks': 'WooCommerce Blocks', 'storefront': 'Storefront',
      'yith-woocommerce-wishlist': 'YITH WooCommerce Wishlist',
      'yith-woocommerce-compare': 'YITH WooCommerce Compare',
      'mailchimp-for-woocommerce': 'Mailchimp for WooCommerce',
      'klaviyo': 'Klaviyo', 'omnisend-connect': 'Omnisend',
      'facebook-for-woocommerce': 'Meta for WooCommerce',
      'google-listings-and-ads': 'Google for WooCommerce',
      'pinterest-for-woocommerce': 'Pinterest for WooCommerce',
      'tiktok-for-business': 'TikTok for Business',
      'snapchat-for-woocommerce': 'Snapchat for WooCommerce',
      'wp-graphql': 'WPGraphQL', 'graphql': 'GraphQL',
      'rest-api': 'REST API', 'jwt-authentication-for-wp-rest-api': 'JWT Authentication',
      'polylang': 'Polylang', 'sitepress-multilingual-cms': 'WPML',
      'translatepress-multilingual': 'TranslatePress', 'weglot': 'Weglot',
      'gtranslate': 'GTranslate', 'loco-translate': 'Loco Translate',
      'duplicate-page': 'Duplicate Page', 'post-duplicator': 'Post Duplicator',
      'safe-svg': 'Safe SVG', 'svg-support': 'SVG Support',
      'enable-svg': 'Enable SVG', 'filebird': 'FileBird',
      'media-library-assistant': 'Media Library Assistant',
      'happyfiles': 'HappyFiles', 'real-media-library-lite': 'Real Media Library',
      'admin-menu-editor': 'Admin Menu Editor', 'admin-columns': 'Admin Columns',
      'white-label-cms': 'White Label CMS', 'customizer-export-import': 'Customizer Export/Import',
      'widget-importer-exporter': 'Widget Importer & Exporter',
      'wordpress-importer': 'WordPress Importer', 'export-media-library': 'Export Media Library',
      'health-check': 'Health Check & Troubleshooting', 'query-monitor': 'Query Monitor',
      'debug-bar': 'Debug Bar', 'user-switching': 'User Switching',
      'maintenance': 'Maintenance', 'coming-soon': 'Coming Soon Page',
      'seedprod': 'SeedProd', 'under-construction-page': 'Under Construction',
      'wp-maintenance-mode': 'LightStart Maintenance Mode',
      'password-protected': 'Password Protected', 'hide-my-wp': 'Hide My WP',
      'wp-hide-security-enhancer': 'WP Hide & Security Enhancer'
    };
    var themeRe = /\/wp-content\/themes\/([a-z0-9._-]+)\//gi;
    var pluginRe = /\/wp-content\/plugins\/([a-z0-9._-]+)\//gi;
    var m, seenThemes = {}, seenPlugins = {};
    while ((m = themeRe.exec(hay)) !== null) {
      var tSlug = m[1].toLowerCase();
      if (!seenThemes[tSlug]) {
        seenThemes[tSlug] = true;
        add(themeNames[tSlug] || cleanSlug(tSlug), 'WordPress Theme', 97, 'theme folder: ' + tSlug);
      }
    }
    var dedicatedPlugins = { 'woocommerce': 1, 'elementor': 1, 'elementor-pro': 1,
      'wordpress-seo': 1, 'seo-by-rank-math': 1, 'wp-seopress': 1, 'wp-rocket': 1,
      'litespeed-cache': 1, 'w3-total-cache': 1, 'perfmatters': 1, 'wordfence': 1,
      'easy-digital-downloads': 1, 'surecart': 1 };
    while ((m = pluginRe.exec(hay)) !== null) {
      var pSlug = m[1].toLowerCase();
      if (!seenPlugins[pSlug] && !dedicatedPlugins[pSlug]) {
        seenPlugins[pSlug] = true;
        add(pluginNames[pSlug] || cleanSlug(pSlug), 'WordPress Plugin', 95, 'plugin folder: ' + pSlug);
      }
    }

    /* ---------- Frameworks / libraries ---------- */
    if (hasGlobal('react', '__react_devtools_global_hook__') || has('data-reactroot', '/react.', 'react.production')) {
      add('React', 'JavaScript Framework', 92, 'React global / asset');
    }
    rule('Next.js', 'JavaScript Framework', 98, ['__next_data__', '/_next/static/']);
    if (hasGlobal('__next_data__', 'next')) add('Next.js', 'JavaScript Framework', 96, 'window.__NEXT_DATA__');
    rule('Vue.js', 'JavaScript Framework', 92, ['data-v-', '__vue__', '/vue.', 'vue.global']);
    rule('Nuxt', 'JavaScript Framework', 96, ['__nuxt__', '/_nuxt/']);
    rule('Angular', 'JavaScript Framework', 96, ['ng-version=', 'ng-app', 'angular.min']);
    rule('Svelte', 'JavaScript Framework', 90, ['svelte-', '__svelte']);
    rule('Astro', 'JavaScript Framework', 94, ['astro-island', '/_astro/']);
    rule('jQuery', 'JavaScript Library', 96, ['jquery.min', 'jquery.js', '/jquery/']);
    if (hasGlobal('jquery')) add('jQuery', 'JavaScript Library', 96, 'window.jQuery');
    rule('GSAP', 'JavaScript Library', 94, ['gsap.min', '/gsap/']);
    rule('Swiper', 'JavaScript Library', 92, ['swiper-bundle', 'swiper.min']);
    rule('Bootstrap', 'CSS Framework', 94, ['bootstrap.min.css', 'bootstrap.css', 'bootstrap.bundle']);
    rule('Tailwind CSS', 'CSS Framework', 80, ['tailwindcss', 'cdn.tailwindcss.com']);

    /* ---------- Analytics / ads / marketing ---------- */
    rule('Google Tag Manager', 'Tag Manager', 98, ['googletagmanager.com/gtm.js', 'gtm-']);
    rule('Google Analytics', 'Analytics', 96, ['google-analytics.com', 'gtag/js', 'googletagmanager.com/gtag']);
    if (/\bg-[a-z0-9]{6,}\b/.test(hay)) add('Google Analytics 4', 'Analytics', 88, 'GA4 measurement ID pattern');
    rule('Meta Pixel', 'Advertising', 96, ['connect.facebook.net', 'fbq(']);
    rule('Google Ads', 'Advertising', 92, ['googleadservices.com', 'aw-']);
    rule('TikTok Pixel', 'Advertising', 94, ['analytics.tiktok.com']);
    rule('LinkedIn Insight', 'Advertising', 94, ['snap.licdn.com']);
    rule('Hotjar', 'Analytics', 95, ['static.hotjar.com']);
    rule('Microsoft Clarity', 'Analytics', 95, ['clarity.ms']);
    rule('Plausible Analytics', 'Analytics', 95, ['plausible.io/js']);
    rule('Matomo', 'Analytics', 94, ['matomo.js', 'piwik.js']);
    rule('Mailchimp', 'Marketing', 94, ['mailchimp.com', 'chimpstatic.com', 'list-manage.com']);
    rule('Klaviyo', 'Marketing', 94, ['klaviyo.com']);
    rule('HubSpot', 'CRM', 94, ['js.hs-scripts.com', 'hubspot.com']);
    rule('Salesforce', 'CRM', 88, ['salesforce.com', 'force.com']);
    rule('Intercom', 'Live Chat', 95, ['widget.intercom.io', 'intercomcdn']);
    rule('Crisp Chat', 'Live Chat', 95, ['client.crisp.chat']);
    rule('Tawk.to', 'Live Chat', 95, ['embed.tawk.to']);
    rule('Zendesk Chat', 'Live Chat', 93, ['zdassets.com', 'zendesk.com']);
    rule('Drift', 'Live Chat', 93, ['js.driftt.com']);
    rule('WhatsApp Chat Widget', 'Live Chat', 82, ['wa.me/', 'api.whatsapp.com/send', 'whatsapp-chat']);

    /* ---------- Payment ---------- */
    rule('Stripe', 'Payment', 97, ['js.stripe.com', 'stripe.com/v3']);
    rule('PayPal', 'Payment', 95, ['paypal.com/sdk', 'paypalobjects.com']);
    rule('Razorpay', 'Payment', 95, ['checkout.razorpay.com']);
    rule('SSLCommerz', 'Payment', 94, ['sslcommerz.com']);
    rule('bKash', 'Payment', 88, ['bkash.com', 'checkout.bka.sh']);
    rule('Square', 'Payment', 92, ['squareup.com', 'web.squarecdn.com']);

    /* ---------- SEO / cache / security ---------- */
    rule('Yoast SEO', 'SEO', 96, ['yoast', 'wordpress-seo']);
    rule('Rank Math SEO', 'SEO', 96, ['rank-math', 'rankmath']);
    rule('SEOPress', 'SEO', 94, ['wp-seopress', 'seopress']);
    rule('WP Rocket', 'Cache / Performance', 95, ['wp-rocket', 'rocketcdn']);
    rule('LiteSpeed Cache', 'Cache / Performance', 94, ['litespeed-cache', 'litespeed']);
    rule('W3 Total Cache', 'Cache / Performance', 94, ['w3-total-cache']);
    rule('Perfmatters', 'Cache / Performance', 92, ['perfmatters']);
    rule('Wordfence', 'Security', 94, ['wordfence']);
    rule('Sucuri', 'Security', 92, ['sucuri.net', 'sucuri-']);
    rule('reCAPTCHA', 'Security', 95, ['google.com/recaptcha', 'recaptcha/api']);
    rule('hCaptcha', 'Security', 95, ['hcaptcha.com']);
    rule('Cloudflare Turnstile', 'Security', 95, ['challenges.cloudflare.com/turnstile']);

    /* ---------- Hosting / CDN / server / language (headers first) ---------- */
    if (headers['cf-ray'] || has('cloudflare')) add('Cloudflare', 'Hosting / CDN', 97, headers['cf-ray'] ? 'cf-ray header' : 'cloudflare asset');
    if (headers['x-vercel-id']) add('Vercel', 'Hosting / CDN', 98, 'x-vercel-id header');
    if (headers['x-nf-request-id']) add('Netlify', 'Hosting / CDN', 98, 'x-nf-request-id header');
    if ((headers['server'] || '').indexOf('cloudfront') !== -1 || has('cloudfront.net')) add('Amazon CloudFront', 'Hosting / CDN', 95, 'CloudFront header/asset');
    rule('BunnyCDN', 'Hosting / CDN', 92, ['b-cdn.net']);
    rule('Fastly', 'Hosting / CDN', 90, ['fastly.net']);
    rule('Google Fonts', 'Fonts', 97, ['fonts.googleapis.com', 'fonts.gstatic.com']);

    var server = headers['server'] || '';
    if (server.indexOf('nginx') !== -1) add('Nginx', 'Web Server', 97, 'Server: ' + server);
    if (server.indexOf('apache') !== -1) add('Apache', 'Web Server', 97, 'Server: ' + server);
    if (server.indexOf('litespeed') !== -1) add('LiteSpeed', 'Web Server', 97, 'Server: ' + server);
    if (server.indexOf('microsoft-iis') !== -1) add('Microsoft IIS', 'Web Server', 97, 'Server: ' + server);
    if (server.indexOf('openresty') !== -1) add('OpenResty', 'Web Server', 95, 'Server: ' + server);

    var powered = headers['x-powered-by'] || '';
    if (powered.indexOf('php') !== -1) add('PHP', 'Programming Language', 98, 'X-Powered-By: ' + powered);
    else if (isWordPress) add('PHP', 'Programming Language', 90, 'WordPress runs on PHP');
    if (powered.indexOf('asp.net') !== -1) add('ASP.NET', 'Programming Language', 98, 'X-Powered-By: ' + powered);
    if (powered.indexOf('express') !== -1) add('Node.js / Express', 'Programming Language', 95, 'X-Powered-By: ' + powered);
    if (cookies.indexOf('phpsessid') !== -1) add('PHP', 'Programming Language', 92, 'PHPSESSID cookie');
    if (cookies.indexOf('laravel_session') !== -1) add('Laravel', 'JavaScript Framework', 94, 'laravel_session cookie');
    if (cookies.indexOf('_shopify') !== -1) add('Shopify', 'CMS', 97, '_shopify cookie');

    /* ---------- Fonts ---------- */
    var fontSet = {};
    (signals.fonts || []).forEach(function (f) {
      String(f).split(',').forEach(function (part) {
        var name = part.replace(/["']/g, '').trim();
        var generic = ['serif', 'sans-serif', 'monospace', 'system-ui', '-apple-system', 'blinkmacsystemfont', 'inherit'];
        if (name && generic.indexOf(name.toLowerCase()) === -1 && name.length < 60) fontSet[name] = true;
      });
    });
    var gfRe = /family=([^&"']+)/gi, gf;
    while ((gf = gfRe.exec(assets)) !== null) {
      decodeURIComponent(gf[1]).split('|').forEach(function (fam) {
        var name = cleanSlug(fam.split(':')[0].replace(/\+/g, ' '));
        if (name) fontSet[name] = true;
      });
    }
    Object.keys(fontSet).slice(0, 12).forEach(function (name) {
      add(name, 'Fonts', 90, 'computed style / Google Fonts');
    });

    /* ---------- Extra rule table + generator ---------- */
    EXTRA_RULES.forEach(function (r) { rule(r[0], r[1], r[2], r[3]); });
    GENERATOR_RULES.forEach(function (r) {
      if (generator.indexOf(r[0]) !== -1) add(r[1], r[2], 97, 'meta generator: ' + generator);
    });
    if ((headers['x-shopify-stage'] || headers['x-shopid'])) add('Shopify', 'CMS', 99, 'Shopify response header');
    if (headers['x-wix-request-id']) add('Wix', 'CMS', 99, 'x-wix-request-id header');
    if (headers['x-drupal-cache'] || headers['x-generator'] && headers['x-generator'].indexOf('drupal') !== -1) add('Drupal', 'CMS', 97, 'Drupal response header');
    if (headers['x-powered-by'] && headers['x-powered-by'].indexOf('wp engine') !== -1) add('WP Engine', 'Hosting / CDN', 97, 'X-Powered-By header');

    /* ---------- Versions (only when publicly exposed) ---------- */
    function setVersion(name, version) {
      if (!version) return;
      found.forEach(function (t) { if (t.name === name && !t.version) t.version = version; });
    }
    var vm;
    if ((vm = generator.match(/wordpress\s+([0-9][0-9.]*)/))) setVersion('WordPress', vm[1]);
    if ((vm = powered.match(/php\/([0-9][0-9.]*)/))) setVersion('PHP', vm[1]);
    if ((vm = server.match(/(?:nginx|apache|litespeed|openresty)\/([0-9][0-9.]*)/))) {
      ['Nginx', 'Apache', 'LiteSpeed', 'OpenResty'].forEach(function (n) { setVersion(n, vm[1]); });
    }
    if ((vm = hay.match(/jquery[-.]([0-9]+\.[0-9]+\.[0-9]+)/))) setVersion('jQuery', vm[1]);
    found.forEach(function (t) {
      if (t.version) return;
      var slug = t.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      var re = new RegExp('/wp-content/(?:plugins|themes)/' + slug + '/[^"\' ]*[?&]ver=([0-9]+\\.[0-9]+(?:\\.[0-9]+){0,2})', 'g');
      var counts = {}, hit;
      while ((hit = re.exec(hay)) !== null) {
        var parts = hit[1].split('.').map(Number);
        if (parts[0] > 30 || parts.some(function (p) { return p > 99; })) continue;
        counts[hit[1]] = (counts[hit[1]] || 0) + 1;
      }
      var best = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
      if (best) t.version = best;
    });

    var results = Array.from(found.values());
    var seenNames = {};
    results = results.filter(function (t) {
      var k = t.name.toLowerCase();
      if (seenNames[k]) return false;
      seenNames[k] = true;
      return true;
    });
    if (seenNames['wpforms lite']) {
      results = results.filter(function (t) { return t.name !== 'WPForms'; });
    }
    results.sort(function (a, b) {
      var ca = CATEGORY_ORDER.indexOf(a.category), cb = CATEGORY_ORDER.indexOf(b.category);
      if (ca !== cb) return ca - cb;
      return b.confidence - a.confidence || a.name.localeCompare(b.name);
    });
    return results;
  }

  root.ABDetector = {
    detect: detect,
    CATEGORY_ORDER: CATEGORY_ORDER,
    RULES: EXTRA_RULES.map(function (r) { return { name: r[0], category: r[1] }; }),
    ruleCount: EXTRA_RULES.length
  };
})(typeof self !== 'undefined' ? self : this);
