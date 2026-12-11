// The boss key's screen: a few dull work mails in place of Threads, in the interface language.
// No chrome.* and no DOM here.
const MAILS = {
  zh: [
    {
      from: '行政部',
      subject: '【會議通知】第四季預算檢討會議',
      daysAgo: 0,
      at: [9, 12],
      body: '各位同仁好：\n\n第四季預算檢討會議訂於本週四下午 2:00，地點在 3 樓第二會議室。\n\n議程：\n1. 第三季預算執行率報告\n2. 第四季各部門需求確認\n3. 臨時動議\n\n請各部門主管於週三下班前，將需求表回傳行政部。若無法出席，請指派代理人參加。\n\n行政部 敬上',
    },
    {
      from: '人資部',
      subject: '年度特休使用提醒',
      daysAgo: 0,
      at: [8, 40],
      unread: true,
      body: '各位同仁好：\n\n提醒您，今年度尚未休完的特休假，請於 12 月 31 日前排定。未休完的天數，依公司規定辦理遞延或折算。\n\n剩餘天數可在人事系統的「請假紀錄」查詢。如有疑問，請洽人資部分機 2105。\n\n人資部',
    },
    {
      from: '資訊室',
      subject: '內部系統例行維護通知',
      daysAgo: 1,
      at: [16, 5],
      unread: true,
      body: '各位同仁好：\n\n為進行例行維護，內部系統將於本週六上午 8:00 至 12:00 暫停服務，期間無法登入請假及報帳系統。\n\n維護完成後不需重新設定。造成不便，敬請見諒。\n\n資訊室',
    },
    {
      from: '總務組',
      subject: '明年度停車證換發',
      daysAgo: 3,
      at: [10, 30],
      body: '各位同仁好：\n\n明年度停車證即日起開始換發，請攜帶舊證至 1 樓總務組辦理，受理時間為週一至週五上午 9:00 至下午 5:00。\n\n舊證使用至 1 月 15 日止。\n\n總務組',
    },
  ],
  en: [
    {
      from: 'Admin Office',
      subject: 'Meeting notice: Q4 budget review',
      daysAgo: 0,
      at: [9, 12],
      body: 'Hi all,\n\nThe Q4 budget review is scheduled for this Thursday at 2:00 PM in Meeting Room 2, 3rd floor.\n\nAgenda:\n1. Q3 budget execution report\n2. Q4 requests from each department\n3. Other business\n\nDepartment heads, please send your request forms to the Admin Office by end of day Wednesday. If you cannot attend, please send someone in your place.\n\nRegards,\nAdmin Office',
    },
    {
      from: 'Human Resources',
      subject: 'Reminder: annual leave',
      daysAgo: 0,
      at: [8, 40],
      unread: true,
      body: 'Hi all,\n\nA reminder to schedule any remaining annual leave before December 31. Unused days will be carried over or paid out according to company policy.\n\nYou can check your remaining days under "Leave records" in the HR system. Questions? Contact HR at ext. 2105.\n\nHuman Resources',
    },
    {
      from: 'IT Services',
      subject: 'Scheduled system maintenance',
      daysAgo: 1,
      at: [16, 5],
      unread: true,
      body: 'Hi all,\n\nInternal systems will be unavailable this Saturday from 8:00 AM to 12:00 PM for routine maintenance. Leave requests and expense claims cannot be filed during this time.\n\nNo action is needed afterwards. Sorry for any inconvenience.\n\nIT Services',
    },
    {
      from: 'Facilities',
      subject: 'Parking permit renewal',
      daysAgo: 3,
      at: [10, 30],
      body: 'Hi all,\n\nParking permits for next year can now be renewed. Please bring your current permit to the Facilities desk on the 1st floor, Monday to Friday, 9:00 AM to 5:00 PM.\n\nCurrent permits remain valid until January 15.\n\nFacilities',
    },
  ],
};

// Sent in office hours: the newest at 9:12 today, or on the day before when the boss key is pressed
// before 9:30.
const OFFICE_START = [9, 30]; // project-defined

// lang: 'zh' or 'en'.
export function bossMails(lang, now = Date.now()) {
  const today = new Date(now);
  const early = today.getHours() * 60 + today.getMinutes() < OFFICE_START[0] * 60 + OFFICE_START[1];
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (early ? 1 : 0));
  return (MAILS[lang] || MAILS.en).map((m, i) => ({
    id: `boss${i}`,
    postId: null,
    folder: 'inbox',
    pageY: 0,
    from: m.from,
    handle: '',
    time: Math.floor(new Date(base.getFullYear(), base.getMonth(), base.getDate() - m.daysAgo, ...m.at).getTime() / 1000),
    subject: m.subject,
    preview: m.body.split('\n\n')[1],
    body: m.body,
    links: [],
    images: [],
    videos: 0,
    liked: false,
    unread: Boolean(m.unread),
  }));
}
