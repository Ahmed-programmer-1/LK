/* إعدادات الإعلانات — تُدار من admin.html ← الإعلانات */

window.ADS_CONFIG = {
  "enabled": true,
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
      "id": "admy1yh9eh",
      "name": "إعلان تجربة",
      "type": "banner",
      "link": "https://example.com",
      "enabled": true,
      "weight": 1,
      "imgMobile": "https://ahmed-programmer-1.github.io/LK/icon-512.png",
      "imgDesktop": "https://ahmed-programmer-1.github.io/LK/icon-512.png",
      "placements": [
        "top"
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
