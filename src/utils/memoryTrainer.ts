import { localDay } from './dailyProgress';

// Phrase boundaries are playback cues only.
const prompts = `
Meet me|outside the concert hall
Our first rehearsal|starts at noon
Keep your ticket|until the break
The bookstore|accepts used textbooks here
Your room key|opens both doors
Please return the brushes|after your class
The last train|leaves in ten minutes
Leave your wet boots|by the door
The student newspaper|needs two more editors
Our library cards|expire every six months
All morning classes|will meet in the courtyard
The choir will perform|before the awards ceremony
You can borrow headphones|from the front desk
Please check your mailbox|before leaving for vacation
The new menu|includes several affordable vegetarian dishes
Visitors can pick up maps|at the main gate
We moved the piano|into the smaller practice room
Please sign your name|below the last entry here
The afternoon workshop|will focus on writing short stories
Your first rent payment|includes a small cleaning fee
You can collect your tickets|at the desk|after lunch
The bus will stop|outside the museum|on Friday morning
Please bring your own towel|when you visit the pool
Our guest speaker|will answer questions|after the short presentation
Students who live nearby|can walk home|after evening classes
The next rehearsal|will take place|in the old city theater
Please put the chairs back|before you leave|the meeting room
If you need a receipt|ask the cashier|for a copy
The bookstore will close early|on the last day|of exams
You can join the tour|even if you arrive|after noon
If the weather improves|we will move the concert|to the garden
Your student card|gives you free admission|to the local history museum
Please leave your contact details|with the receptionist|before you go upstairs
The volunteers who arrive first|will help us set up|the tables
We have reserved two seats|near the front|for your visiting parents
After you finish your application|send a copy|to the housing office downstairs
The musicians will need|a few extra minutes|to prepare for the performance
Anyone interested in photography|can borrow a camera|from the student union office
Please check the schedule again|because the afternoon session|has been moved upstairs
The paintings on the left|were donated last year|by a local family
If you plan to stay late|please tell the guard|at the front entrance
The tickets you bought online|can be exchanged for seats|closer to the stage
Students who miss the bus|should wait near the fountain|for the next one
Before the guests arrive|we need to put fresh flowers|on every dinner table
You can use the music room|as long as you return|the key afterwards
Although the library closes early today|you can still return books|through the slot outside
The students who organized the festival|will meet in the cafeteria|after their final class
Please bring a copy of your schedule|so we can find|a suitable meeting time
Our guide will meet you|at the entrance to the gallery|just before it opens
If your bicycle needs repairs|the shop across the street|offers discounts to college students
You will need to show your ticket|each time you enter the hall|during the festival
The professor asked us to read|the first chapter of the book|before our next meeting
If you want to join the choir|please sign the sheet|on the bulletin board downstairs
We can move the tables outside|once the rain stops|and the courtyard is dry again
Before you leave the theater|make sure you have collected|all your belongings from the lobby
The students who signed up yesterday|will receive an email tomorrow|with details about the weekend trip
If the main entrance is closed|please use the smaller door|on the other side of the building
Our instructor will show you|how to adjust the seat|before you begin your first driving lesson
You may borrow a laptop|for up to three days|if you have a valid student card
After the last speaker finishes|we will take a short break|before we start the group discussion
Please remember to take your shoes off|before you step onto the floor|of the new dance studio
Students who would like to attend the play|should reserve their seats|by the end of this week
If you have trouble finding your room|ask one of the volunteers|wearing a bright yellow jacket outside
The first bus leaves the station at seven|but there is another one|about twenty minutes later
When the tour is over|you can spend some time in the shop|near the main exit downstairs
`.trim().split('\n');
export const drills = prompts.map(line => {
  const parts = (line + '.').split('|');
  const text = parts.join(' ');
  return { text, length: text.split(' ').length, steps: parts.map((_,i)=>parts.slice(i).join(' ')).reverse() };
});
export type Drill = typeof drills[number];
export const targetFor = (n:number) => n<=8 ? 95 : n<=10 ? 90 : n<=12 ? 80 : n<=14 ? 75 : 65;
export interface MemoryAttempt {
  at:string; text:string; length:number; response:string; percentage:number; first:boolean;
  missed:Record<string,string[]>; extras:string[]; target:number;
}
export function readAttempts(key:string):MemoryAttempt[] {
  try {
    const rows = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(rows) ? rows.filter(r=>r?.text && r.at && Number.isFinite(r.percentage)) : [];
  } catch { return []; }
}
export function missedParts(statuses:{word:string;status:string}[]) {
  const missed:Record<string,string[]> = { Beginning:[], Middle:[], End:[] };
  const words = statuses.filter(w=>w.status!=='extra');
  words.forEach((w,i)=>{
    if(w.status==='missed') missed[Object.keys(missed)[Math.floor(3*(i+.5)/words.length)]].push(w.word);
  });
  return missed;
}
export function upcoming(rows:MemoryAttempt[],length:number,review=true,today=localDay(new Date())) {
  const latest = new Map(rows.filter(r=>r.first).map(r=>[r.text,r]));
  const due = review && rows.find(r=>latest.get(r.text)===r && r.percentage<r.target && localDay(r.at)<today && drills.some(d=>d.text===r.text));
  if(due) return { drill:drills.find(d=>d.text===due.text)!, due:true };
  const pool = drills.filter(d=>d.length===length);
  const unseen = pool.filter(d=>!latest.has(d.text));
  const drill = unseen.length ? unseen[Math.floor(Math.random()*unseen.length)] :
    pool.sort((a,b)=>latest.get(a.text)!.at.localeCompare(latest.get(b.text)!.at))[0];
  return {drill,due:false};
}
export function advance(rows:MemoryAttempt[],length:number) {
  const recent = rows.filter(r=>r.first && r.length===length).slice(-5);
  return length<18 && recent.filter(r=>r.percentage>=r.target).length>=4 && recent.length===5 ? length+1 : length;
}
