/* إعدادات الإعلانات — تُدار من admin.html ← الإعلانات */

window.ADS_CONFIG = {
  "enabled": false,
  "rules": {
    "course": {
      "bannerTop": true,
      "bannerBottom": true,
      "bannerFloat": true,
      "popup": true,
      "redirect": true,
      "pageScript": false,
      "smartLink": false
    }
  },
  "myAds": [
    {
      "id": "admxx55ejf",
      "name": "اعلان تجريبي",
      "type": "banner",
      "link": "https://www.google.com",
      "enabled": true,
      "weight": 7,
      "imgMobile": "https://raw.githubusercontent.com/Ahmed-programmer-1/LK/main/images/ad-mxx54i2o.webp",
      "imgDesktop": "https://raw.githubusercontent.com/Ahmed-programmer-1/LK/main/images/ad-mxx54phw.webp",
      "placements": [
        "top",
        "bottom",
        "float",
        "dlpage-top",
        "dlpage-bottom",
        "popup"
      ],
      "onlyCourses": [
        "AAA1"
      ],
      "devices": [
        "mobile",
        "tablet",
        "desktop"
      ]
    }
  ],
  "networks": [],
  "redirect": {
    "freeSteps": 1,
    "minGapSec": 60,
    "urls": [
      {
        "id": "rd1",
        "name": "https://www.google.com",
        "url": "https://www.google.com"
      }
    ]
  },
  "popup": {
    "delaySec": 10,
    "everyMin": 15
  },
  "smartLinks": [],
  "scripts": [],
  "attract": {
    "enabled": false,
    "shine": true,
    "cta": []
  },
  "framed": {
    "seconds": 8
  },
  "seoSafe": true,
  "floatOn": "both",
  "blockedSections": []
};
