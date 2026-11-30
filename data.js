// Fictional households and history for the Vaani prototype. No real people or health records.
(function () {
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const rel = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return iso(d); };

  const worker = { photo: 'geeta.jpg', phc: 'Rampur PHC', phcHi: 'रामपुर PHC', name: 'Geeta Kumari', nameHi: 'गीता कुमारी', village: 'Rampur · Ward 3', villageHi: 'रामपुर · वार्ड 3' };

  const households = [
    {
      id: 'h-rani', photo: 'rani.jpg', x: 92, y: 76, phone: '+91 9xxxx xx412', name: 'Rani Devi', nameHi: 'रानी देवी', aliases: ['rani', 'रानी', 'raani'],
      address: 'House 12, Ward 3', addressHi: 'मकान 12, वार्ड 3',
      members: 'Rani (24), Suresh (27)', tag: 'anc', note: 'Pregnant · 7 months', noteHi: 'गर्भवती · 7 महीने',
    },
    {
      id: 'h-sunita', photo: 'sunita.jpg', x: 196, y: 64, phone: '+91 9xxxx xx118', name: 'Sunita Yadav', nameHi: 'सुनीता यादव', aliases: ['sunita', 'सुनीता'],
      address: 'House 4, Ward 3', addressHi: 'मकान 4, वार्ड 3',
      members: 'Sunita (22), baby Aarav (3 weeks)', tag: 'newborn', note: 'Newborn · 3 weeks', noteHi: 'नवजात · 3 हफ्ते',
    },
    {
      id: 'h-meena', photo: 'meena.jpg', x: 236, y: 118, phone: '+91 9xxxx xx730', name: 'Meena Kumari', nameHi: 'मीना कुमारी', aliases: ['meena', 'मीना'],
      address: 'House 19, Ward 3', addressHi: 'मकान 19, वार्ड 3',
      members: 'Meena (29), Rohan (9 months)', tag: 'immunisation', note: 'Child · 9 months', noteHi: 'बच्चा · 9 महीने',
      child: 'Rohan',
    },
    {
      id: 'h-lakshmi', photo: 'lakshmi-bai.jpg', x: 126, y: 168, highRisk: true, phone: '+91 9xxxx xx205', name: 'Lakshmi Bai', nameHi: 'लक्ष्मी बाई', aliases: ['lakshmi', 'laxmi', 'लक्ष्मी'],
      address: 'House 7, Ward 3', addressHi: 'मकान 7, वार्ड 3',
      members: 'Lakshmi (34), Mohan (38), 2 children', tag: 'ncd', note: 'NCD screening', noteHi: 'NCD जांच',
    },
    {
      id: 'h-pooja', photo: 'pooja.jpg', x: 274, y: 176, phone: '+91 9xxxx xx964', name: 'Pooja Sharma', nameHi: 'पूजा शर्मा', aliases: ['pooja', 'puja', 'पूजा'],
      address: 'House 23, Ward 3', addressHi: 'मकान 23, वार्ड 3',
      members: 'Pooja (28), Anil (31), 2 children', tag: 'fp', note: 'Family planning', noteHi: 'परिवार नियोजन',
    },
    {
      id: 'h-kavita', photo: 'kavita.jpg', x: 206, y: 198, highRisk: true, phone: '+91 9xxxx xx351', name: 'Kavita Singh', nameHi: 'कविता सिंह', aliases: ['kavita', 'कविता'],
      address: 'House 31, Ward 3', addressHi: 'मकान 31, वार्ड 3',
      members: 'Kavita (31), Raj (34)', tag: 'anc', note: 'Pregnant · 4 months', noteHi: 'गर्भवती · 4 महीने',
    },
  ];

  const visits = [
    {
      id: 'v1', householdId: 'h-rani', date: rel(-21), type: { key: 'type.anc' },
      observations: [{ text: 'Had ANC checkup at the PHC. Feeling well.' }],
      actions: [{ text: 'Gave IFA tablets for the month' }],
      transcript: 'Visited Rani, she went for her checkup at the PHC last week and is feeling well. I gave her IFA tablets for this month.',
    },
    {
      id: 'v2', householdId: 'h-sunita', date: rel(-3), type: { key: 'type.newborn' },
      observations: [{ text: 'Baby feeding well, cord dry' }],
      actions: [{ key: 'act.breastfeeding' }],
      transcript: 'सुनीता के घर गई, बच्चा अच्छे से दूध पी रहा है। मैंने स्तनपान के बारे में फिर से समझाया।',
    },
    {
      id: 'v3', householdId: 'h-meena', date: rel(-10), type: { key: 'type.immunisation' },
      observations: [{ text: 'Rohan due for MR-1 vaccine' }],
      actions: [{ text: 'Told Meena about the next VHND date' }],
      transcript: 'Meena ke ghar gayi, Rohan ka MR vaccine due hai. Maine VHND ki date bata di.',
    },
    {
      id: 'v4', householdId: 'h-lakshmi', date: rel(-14), type: { key: 'type.ncd' },
      observations: [{ text: 'Screening form filled' }],
      actions: [{ text: 'Asked her to keep the referral slip safe' }],
      transcript: 'Lakshmi Bai ka screening form bhar diya. Referral slip sambhaal ke rakhne ko bola.',
    },
  ];

  const tasks = [
    { id: 't1', householdId: 'h-meena', title: 'Bring Rohan for MR-1 vaccine at VHND', who: 'aww', due: rel(0), done: false, createdFrom: 'v3' },
    { id: 't2', householdId: 'h-kavita', title: 'Remind Kavita about her TD injection', who: '', due: rel(-1), done: false },
    { id: 't3', householdId: 'h-lakshmi', title: 'Check Lakshmi has her referral slip', who: '', due: rel(2), done: false, createdFrom: 'v4' },
    { id: 't4', householdId: 'h-sunita', title: 'Weigh baby Aarav on next visit', who: '', due: rel(-3), done: true, createdFrom: 'v2' },
  ];

  const plannedToday = ['h-rani', 'h-sunita', 'h-meena', 'h-lakshmi'];

  const peers = [
    { id: 'p-savitri', name: 'Savitri Devi', nameHi: 'सावित्री देवी', village: 'Kishanpur', photo: 'savitri.jpg', points: 410 },
    { id: 'p-rekha', name: 'Rekha Verma', nameHi: 'रेखा वर्मा', village: 'Bhawanipur', photo: 'rekha.jpg', points: 355 },
    { id: 'p-sarla', name: 'Sarla Yadav', nameHi: 'सरला यादव', village: 'Rampur Ward 1', photo: 'sarla.jpg', points: 290 },
    { id: 'p-anita', name: 'Anita Pal', nameHi: 'अनीता पाल', village: 'Sonpur', photo: 'anita.jpg', points: 240 },
    { id: 'p-pushpa', name: 'Pushpa Kumari', nameHi: 'पुष्पा कुमारी', village: 'Rampur Ward 5', photo: 'pushpa.jpg', points: 175 },
  ];

  window.VAANI_SEED = { worker, households, visits, tasks, plannedToday, peers, learned: {} };
  window.VaaniDate = { iso, rel };
})();
