// Parse common numbered exam layouts. Unknown answers are left for the teacher.
export function parsePdfQuestions(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').map(s => s.trim()).filter(Boolean);
  const drafts = [];
  const keys = new Map();
  let current = null;
  let inKey = false;
  let field = 'text';
  for (const line of lines) {
    if (/^(?:answer\s*key|answers|solutions)\s*:?\s*$/i.test(line)) { inKey = true; continue; }
    if (inKey) {
      for (const match of line.matchAll(/(?:^|[\s,;])(\d+)[.) :]\s*([A-F]|True|False)(?=$|[\s,;])/gi)) keys.set(Number(match[1]), match[2]);
      continue;
    }
    const start = line.match(/^(?:question\s*|q\s*)?(\d+)\s*[.):]\s*(.+)$/i);
    if (start) {
      current = { number: Number(start[1]), text: start[2], options: [], answer: '', explanation: '' };
      drafts.push(current); field = 'text'; continue;
    }
    if (!current) continue;
    const option = line.match(/^(?:\(([a-f])\)|([a-f])[.)])\s*(.+)$/i);
    if (option) {
      current.options.push({ id: (option[1] || option[2]).toLowerCase(), text: option[3] });
      field = 'option'; continue;
    }
    const answer = line.match(/^(?:answer|ans|correct(?:\s+answer)?)\s*[:=-]\s*(.+)$/i);
    if (answer) { current.answer = answer[1]; field = 'answer'; continue; }
    const explanation = line.match(/^(?:explanation|solution|reason)\s*[:=-]\s*(.+)$/i);
    if (explanation) { current.explanation = explanation[1]; field = 'explanation'; continue; }
    if (field === 'option' && current.options.length) current.options[current.options.length - 1].text += ' ' + line;
    else if (field === 'explanation') current.explanation += ' ' + line;
    else if (field === 'text') current.text += ' ' + line;
  }
  return drafts.map(d => {
    const isBoolean = d.options.length === 2 && d.options.every(o => /^(true|false)$/i.test(o.text.trim()));
    const options = isBoolean ? d.options.map(o => ({ ...o, id: o.text.toLowerCase().trim() })) : d.options;
    const raw = String(d.answer || keys.get(d.number) || '').trim().replace(/[.)]$/, '');
    let correctAnswers = [];
    if (options.length) {
      const parts = raw.split(/\s*[,;/]\s*/).filter(Boolean);
      const mapped = parts.map(p => {
        const value = p.toLowerCase();
        const index = options.findIndex((o, i) => o.id === value || o.text.toLowerCase().trim() === value || d.options[i].id === value);
        return index < 0 ? undefined : options[index].id;
      });
      if (mapped.length && mapped.every(Boolean)) correctAnswers = [...new Set(mapped)];
    } else if (raw) correctAnswers = [raw];
    return {
      isNew: true, type: isBoolean ? 'true_false' : options.length > 1 ? (correctAnswers.length > 1 ? 'multi_select' : 'mcq') : 'short_answer',
      text: d.text.slice(0, 1200), options: options.length > 1 ? options : [], correctAnswers,
      explanation: d.explanation.slice(0, 1500), hint: '', imageUrl: '', topic: '', difficulty: 'medium',
      marks: 10, timeLimit: 30, saveToBank: true,
    };
  });
}
