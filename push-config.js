/* إعدادات الإشعارات (عامة) — من admin.html ← الإشعارات. المفتاح السري مش هنا أبدًا. */

window.PUSH_CONFIG = {
  "enabled": true,
  "appId": "74cd00a5-1666-4ee1-b663-8fcf66287449",
  "templates": {
    "new_episode": {
      "name": "حلقة جديدة",
      "heading": "حلقة جديدة في {course} 🎬",
      "body": "نزلت «{episode}» — شاهدها الآن!"
    },
    "many_episodes": {
      "name": "عدّة حلقات جديدة",
      "heading": "حلقات جديدة في {course} 🎬",
      "body": "نزل {count} حلقات جديدة — أحدثها «{episode}»"
    },
    "custom": {
      "name": "رسالة مخصّصة",
      "heading": "{course}",
      "body": "{episode}"
    }
  }
};
