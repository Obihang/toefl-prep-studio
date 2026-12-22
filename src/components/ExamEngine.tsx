import React, { useState, useEffect, useRef } from 'react';
import {
  CURATED_COMPLETE_WORDS,
  CURATED_READING_PASSAGES,
  CURATED_LISTENING,
  CURATED_LISTEN_REPEAT,
  CURATED_SPEAKING_INTERVIEWS,
  CURATED_BUILD_SENTENCES,
  CURATED_WRITE_EMAILS,
  CURATED_ACADEMIC_DISCUSSIONS,
  CompleteWordsTask,
  ReadingPassageTask,
  ListeningTask,
  ListenRepeatTask,
  SpeakingInterviewTask,
  BuildSentenceTask,
  WriteEmailTask,
  AcademicDiscussionTask,
} from '../data/curatedQuestions';
import { TaskType } from '../types';
import { getLoadedCuratedTasks, syncCuratedQuestionBank } from '../utils/questionBankStorage';
import { normalizeTaskData } from '../utils/taskNormalizer';
import type { DailyLifeTask } from './tasks/DailyLifeView';
import type { ListeningChooseResponseTask } from './tasks/ListeningChooseResponseView';
import type { ListeningAnnouncementTask } from './tasks/ListeningAnnouncementView';
import type { ListeningAcademicTalkTask } from './tasks/ListeningAcademicTalkView';
import { MockRun } from './mock/MockRun';
import {
  convertScaledToBand6,
  getCefrFromBand6,
  getCompletedQuestionIds,
} from '../utils/scoreTracker';
import { hasAnyProviderKey } from '../utils/apiKey';
import { callBackendGenerate } from '../services/geminiService';
import { saveVerifiedQuestion } from '../utils/questionBankStorage';
import { CURATED_MOCK_EXAM_SETS, MockExamSet } from '../utils/mockExamSetsBank';
import {
  syncAndGetMockExamSets,
  generateAndSaveNewAiMockExamSet,
  getMockSetScores,
  saveMockSetScore,
  saveExamResult,
  MockSetScoreSummary,
} from '../utils/examStorage';
import {
  Clock,
  ArrowRight,
  Award,
  CheckCircle2,
  ShieldCheck,
  GitBranch,
  Sparkles,
  Loader2,
  BookOpen,
  Shuffle,
  Play,
  RotateCcw,
  BarChart3,
  ArrowLeft,
} from 'lucide-react';

export { TaskType };

export type AdaptiveModuleStage =
  | 'READING_MODULE_1'
  | 'READING_MODULE_2'
  | 'LISTENING_MODULE_1'
  | 'LISTENING_MODULE_2'
  | 'WRITING_SINGLE'
  | 'SPEAKING_SINGLE';

export type AdaptiveTrack = 'higher' | 'standard';

export interface SectionTaskDescriptor {
  slotKey: string;
  taskType: TaskType;
  taskTypeId: string;
  label: string;
  stageLabel: string;
  moduleStage: AdaptiveModuleStage;
  moduleNumber?: 1 | 2;
}

/** Official 2026 ETS Section Order: Reading -> Listening -> Writing -> Speaking (PDF Page 4) */
export interface SectionConfig {
  id: string;
  name: string;
  sectionKey: 'Reading' | 'Listening' | 'Writing' | 'Speaking';
  officialTime: number; // in seconds
  quickTime: number; // in seconds
  type: string;
  tasks: SectionTaskDescriptor[];
}

export const OFFICIAL_SECTIONS_2026: SectionConfig[] = [
  {
    id: 'reading',
    name: 'Reading Section',
    sectionKey: 'Reading',
    officialTime: 1800,
    quickTime: 900,
    type: 'reading-passage',
    tasks: [
      // Module 1 (Routing Stage)
      {
        slotKey: 'reading_m1_complete_words',
        taskType: TaskType.READING_COMPLETE_WORDS,
        taskTypeId: 'complete-words',
        label: 'Complete the Words (C-Test)',
        stageLabel: 'Module 1 · Task 1',
        moduleStage: 'READING_MODULE_1',
        moduleNumber: 1,
      },
      {
        slotKey: 'reading_m1_daily_life',
        taskType: TaskType.READING_DAILY_LIFE,
        taskTypeId: 'daily-life',
        label: 'Read in Daily Life',
        stageLabel: 'Module 1 · Task 2',
        moduleStage: 'READING_MODULE_1',
        moduleNumber: 1,
      },
      {
        slotKey: 'reading_m1_academic',
        taskType: TaskType.READING_ACADEMIC,
        taskTypeId: 'reading-academic',
        label: 'Academic Passage',
        stageLabel: 'Module 1 · Task 3',
        moduleStage: 'READING_MODULE_1',
        moduleNumber: 1,
      },
      // Module 2 (Adaptive Stage)
      {
        slotKey: 'reading_m2_complete_words',
        taskType: TaskType.READING_COMPLETE_WORDS,
        taskTypeId: 'complete-words',
        label: 'Complete the Words (Adaptive)',
        stageLabel: 'Module 2 · Task 1',
        moduleStage: 'READING_MODULE_2',
        moduleNumber: 2,
      },
      {
        slotKey: 'reading_m2_daily_life',
        taskType: TaskType.READING_DAILY_LIFE,
        taskTypeId: 'daily-life',
        label: 'Read in Daily Life (Adaptive)',
        stageLabel: 'Module 2 · Task 2',
        moduleStage: 'READING_MODULE_2',
        moduleNumber: 2,
      },
      {
        slotKey: 'reading_m2_academic',
        taskType: TaskType.READING_ACADEMIC,
        taskTypeId: 'reading-academic',
        label: 'Academic Passage (Adaptive)',
        stageLabel: 'Module 2 · Task 3',
        moduleStage: 'READING_MODULE_2',
        moduleNumber: 2,
      },
    ],
  },
  {
    id: 'listening',
    name: 'Listening Section',
    sectionKey: 'Listening',
    officialTime: 1740,
    quickTime: 900,
    type: 'listening-dialogue',
    tasks: [
      // Module 1 (Routing Stage)
      {
        slotKey: 'listening_m1_choose_response',
        taskType: TaskType.LISTENING_CHOOSE_RESPONSE,
        taskTypeId: 'listening-choose-response',
        label: 'Choose a Response',
        stageLabel: 'Module 1 · Task 1',
        moduleStage: 'LISTENING_MODULE_1',
        moduleNumber: 1,
      },
      {
        slotKey: 'listening_m1_conversation',
        taskType: TaskType.LISTENING_CONVERSATION,
        taskTypeId: 'listening-dialogue',
        label: 'Campus Conversation',
        stageLabel: 'Module 1 · Task 2',
        moduleStage: 'LISTENING_MODULE_1',
        moduleNumber: 1,
      },
      {
        slotKey: 'listening_m1_announcement',
        taskType: TaskType.LISTENING_ANNOUNCEMENT,
        taskTypeId: 'listening-announcement',
        label: 'Campus Announcement',
        stageLabel: 'Module 1 · Task 3',
        moduleStage: 'LISTENING_MODULE_1',
        moduleNumber: 1,
      },
      {
        slotKey: 'listening_m1_academic_talk',
        taskType: TaskType.LISTENING_ACADEMIC_TALK,
        taskTypeId: 'listening-academic-talk',
        label: 'Academic Talk / Lecture',
        stageLabel: 'Module 1 · Task 4',
        moduleStage: 'LISTENING_MODULE_1',
        moduleNumber: 1,
      },
      // Module 2 (Adaptive Stage)
      {
        slotKey: 'listening_m2_choose_response',
        taskType: TaskType.LISTENING_CHOOSE_RESPONSE,
        taskTypeId: 'listening-choose-response',
        label: 'Choose a Response (Adaptive)',
        stageLabel: 'Module 2 · Task 1',
        moduleStage: 'LISTENING_MODULE_2',
        moduleNumber: 2,
      },
      {
        slotKey: 'listening_m2_conversation',
        taskType: TaskType.LISTENING_CONVERSATION,
        taskTypeId: 'listening-dialogue',
        label: 'Campus Conversation (Adaptive)',
        stageLabel: 'Module 2 · Task 2',
        moduleStage: 'LISTENING_MODULE_2',
        moduleNumber: 2,
      },
      {
        slotKey: 'listening_m2_announcement',
        taskType: TaskType.LISTENING_ANNOUNCEMENT,
        taskTypeId: 'listening-announcement',
        label: 'Campus Announcement (Adaptive)',
        stageLabel: 'Module 2 · Task 3',
        moduleStage: 'LISTENING_MODULE_2',
        moduleNumber: 2,
      },
      {
        slotKey: 'listening_m2_academic_talk',
        taskType: TaskType.LISTENING_ACADEMIC_TALK,
        taskTypeId: 'listening-academic-talk',
        label: 'Academic Talk / Lecture (Adaptive)',
        stageLabel: 'Module 2 · Task 4',
        moduleStage: 'LISTENING_MODULE_2',
        moduleNumber: 2,
      },
    ],
  },
  {
    id: 'writing',
    name: 'Writing Section',
    sectionKey: 'Writing',
    officialTime: 1380,
    quickTime: 600,
    type: 'academic-discussion',
    tasks: [
      {
        slotKey: 'writing_build_sentence',
        taskType: TaskType.WRITING_BUILD_SENTENCE,
        taskTypeId: 'build-sentence',
        label: 'Build a Sentence',
        stageLabel: 'Task 1 · Syntactic Frame',
        moduleStage: 'WRITING_SINGLE',
      },
      {
        slotKey: 'writing_email',
        taskType: TaskType.WRITING_EMAIL,
        taskTypeId: 'write-email',
        label: 'Write an Email (7m)',
        stageLabel: 'Task 2 · Campus Email',
        moduleStage: 'WRITING_SINGLE',
      },
      {
        slotKey: 'writing_discussion',
        taskType: TaskType.WRITING_DISCUSSION,
        taskTypeId: 'academic-discussion',
        label: 'Academic Discussion (10m)',
        stageLabel: 'Task 3 · Seminar Post',
        moduleStage: 'WRITING_SINGLE',
      },
    ],
  },
  {
    id: 'speaking',
    name: 'Speaking Section',
    sectionKey: 'Speaking',
    officialTime: 480,
    quickTime: 300,
    type: 'speaking-interview',
    tasks: [
      {
        slotKey: 'speaking_listen_repeat',
        taskType: TaskType.SPEAKING_LISTEN_REPEAT,
        taskTypeId: 'listen-repeat',
        label: 'Listen & Repeat (7 Sentences)',
        stageLabel: 'Task 1 · Campus Scenario',
        moduleStage: 'SPEAKING_SINGLE',
      },
      {
        slotKey: 'speaking_interview',
        taskType: TaskType.SPEAKING_INTERVIEW,
        taskTypeId: 'speaking-interview',
        label: 'Take an Interview (4 Questions)',
        stageLabel: 'Task 2 · 45s Responses',
        moduleStage: 'SPEAKING_SINGLE',
      },
    ],
  },
];

const FALLBACK_DAILY_LIFE_LIST: DailyLifeTask[] = [
  {
    id: 'dl-mock-1',
    title: 'University Health Center: Flu Vaccination Clinic Notice',
    formatType: 'Campus Notice',
    level: 'intermediate',
    topic: 'campus-life',
    text:
      'The University Student Health Center will host its annual walk-in influenza vaccination clinic next Tuesday through Thursday from 9:00 AM to 4:00 PM in the Student Union Ballroom. All enrolled undergraduate and graduate students with a valid university ID card may receive the vaccine at no cost. Students who have private health insurance are asked to upload a photo of their insurance card to the Patient Portal at least 24 hours prior to arriving so the clinic can process claims efficiently.',
    questions: [
      {
        q: 'What is required for students to receive the flu vaccine at no cost?',
        options: [
          'A scheduled appointment with a primary care physician',
          'A valid university student identification card',
          'A referral letter from an academic advisor',
          'Payment of a $15 student wellness fee at the door',
        ],
        answer: 1,
        why: 'The notice explicitly states that all enrolled students with a valid university ID card may receive the vaccine at no cost.',
      },
      {
        q: 'What are students with private health insurance asked to do before visiting the clinic?',
        options: [
          'Call the insurance provider to request pre-authorization',
          'Arrive before 8:00 AM on Tuesday morning',
          'Upload an image of their insurance card to the Patient Portal at least 24 hours in advance',
          'Bring a printed paper copy of their immunization history',
        ],
        answer: 2,
        why: 'Students with private insurance are asked to upload a photo of their insurance card to the Patient Portal at least 24 hours prior to arriving.',
      },
    ],
  },
  {
    id: 'dl-mock-2',
    title: 'Graduate Library: Extended Finals Week Reserve Policy',
    formatType: 'Library Memorandum',
    level: 'advanced',
    topic: 'campus-life',
    text:
      'Beginning December 4, the Main Research Library will remain open 24 hours a day through the conclusion of final examinations. Course-reserve textbooks and reference binders may be checked out for three-hour intervals inside the building; however, overnight borrowing of reserve materials is strictly suspended during finals week so that all seminar participants retain equitable access. Late returns will incur an immediate hold on spring registration.',
    questions: [
      {
        q: 'What change takes effect during finals week regarding course-reserve materials?',
        options: [
          'They may only be accessed digitally from off-campus apartments',
          'Overnight borrowing is suspended and loans are limited to three-hour in-library intervals',
          'Only graduate teaching assistants are permitted to check out reserve binders',
          'The checkout period is extended to seven full days',
        ],
        answer: 1,
        why: 'The policy states that course-reserve items may be checked out for three-hour intervals inside the building and overnight borrowing is suspended.',
      },
      {
        q: 'What is the consequence of returning a reserve item late during finals week?',
        options: [
          'A temporary hold placed on spring semester course registration',
          'Loss of campus dining hall privileges',
          'Mandatory attendance at a library orientation workshop',
          'Cancellation of dormitory housing for the winter break',
        ],
        answer: 0,
        why: 'The memorandum specifies that late returns will incur an immediate hold on spring registration.',
      },
    ],
  },
];

const FALLBACK_CHOOSE_RESPONSE_LIST: ListeningChooseResponseTask[] = [
  {
    id: 'lcr-mock-1',
    title: 'Campus Exchanges — Choose the Best Response (Set A)',
    level: 'intermediate',
    topic: 'campus-life',
    items: [
      {
        audioPrompt: 'Excuse me, do you happen to know if the third-floor quiet study rooms require an advance reservation?',
        speakerName: 'Campus Student',
        speakerGender: 'female',
        options: [
          'Yes, you can book a two-hour slot on the library website.',
          'The third floor was renovated last semester.',
          'I returned those reference books yesterday afternoon.',
          'No, the chemistry lab is in the science building.',
        ],
        answer: 0,
        why: 'Directly answers whether an advance reservation is needed and explains how to book.',
      },
      {
        audioPrompt: 'I missed the first ten minutes of Professor Miller’s lecture—did she mention when our lab reports are due?',
        speakerName: 'Classmate',
        speakerGender: 'male',
        options: [
          'The lecture hall was completely full today.',
          'She extended the deadline to next Monday at five o’clock.',
          'Yes, I really enjoyed the guest speaker’s presentation.',
          'You can buy the lab manual at the campus bookstore.',
        ],
        answer: 1,
        why: 'Directly answers the question about when the lab reports are due.',
      },
    ],
  },
  {
    id: 'lcr-mock-2',
    title: 'Academic Advising & Department Office Exchanges (Set B)',
    level: 'advanced',
    topic: 'campus-life',
    items: [
      {
        audioPrompt: 'Why was the undergraduate research symposium moved from the auditorium to the science atrium?',
        speakerName: 'Graduate Advisor',
        speakerGender: 'female',
        options: [
          'Because over forty additional poster presenters registered this year.',
          'Yes, the keynote speaker studies atmospheric chemistry.',
          'I submitted my abstract before last Friday’s deadline.',
          'The science building closes at nine o’clock on weekends.',
        ],
        answer: 0,
        why: 'Explains the specific reason why the venue was changed.',
      },
      {
        audioPrompt: 'Could you verify whether Dr. Patel signed my independent study approval form before she left for the conference?',
        speakerName: 'Undergraduate Student',
        speakerGender: 'male',
        options: [
          'The conference is being held in Chicago this year.',
          'Let me check the outgoing folder on the department coordinator’s desk.',
          'Independent study courses are worth three academic credits.',
          'No, I haven’t taken her introductory seminar yet.',
        ],
        answer: 1,
        why: 'Directly responds to the request to verify whether the signed form is in the office.',
      },
    ],
  },
];

const FALLBACK_ANNOUNCEMENT_LIST: ListeningAnnouncementTask[] = [
  {
    id: 'la-mock-1',
    title: 'Campus Shuttle Route Adjustment During Science Quad Construction',
    context: 'Campus Transit Broadcast',
    speakerName: 'Transit Coordinator',
    speakerGender: 'female',
    level: 'intermediate',
    topic: 'campus-life',
    script:
      'Attention all students and faculty using the East Loop campus shuttle. Beginning this Monday, the stop in front of the Physical Sciences Building will be temporarily closed for two weeks while crews repave the main pedestrian walkway. During this period, all East Loop shuttles will pick up and drop off passengers at the temporary shelter located just north of the University Botanical Gardens. Shuttles will continue to run every ten minutes between 7:30 AM and 10:00 PM.',
    questions: [
      {
        q: 'What is the main purpose of the announcement?',
        options: [
          'To announce a permanent reduction in evening shuttle hours',
          'To inform passengers about a temporary shuttle stop relocation',
          'To recruit student drivers for the campus transit system',
          'To explain new parking permit fees for faculty members',
        ],
        answer: 1,
        why: 'The announcer explains that the Physical Sciences Building shuttle stop is temporarily relocating to the Botanical Gardens shelter.',
      },
      {
        q: 'Why is the Physical Sciences Building stop being closed?',
        options: [
          'The main pedestrian walkway is being repaved.',
          'A new chemistry laboratory is being constructed.',
          'The University Botanical Gardens is hosting a conference.',
          'Several shuttle buses are undergoing routine maintenance.',
        ],
        answer: 0,
        why: 'The announcement states that crews will be repaving the main pedestrian walkway for two weeks.',
      },
    ],
  },
  {
    id: 'la-mock-2',
    title: 'Undergraduate Research Grant Proposal Workshop',
    context: 'Academic Department Announcement',
    speakerName: 'Dean of Undergraduate Studies',
    speakerGender: 'male',
    level: 'advanced',
    topic: 'campus-life',
    script:
      'Good afternoon, everyone. Before we begin today’s colloquium, I want to remind juniors and seniors applying for Summer Undergraduate Research Fellowships that the mandatory budget-preparation workshop will take place this Thursday at 4:00 PM in Hall 204. Because this year’s fellowship stipends now cover off-campus archival travel as well as laboratory consumables, all applicants must submit an itemized expense worksheet endorsed by their faculty mentor no later than November 15.',
    questions: [
      {
        q: 'Who is required to attend the Thursday afternoon workshop?',
        options: [
          'First-year students enrolling in introductory laboratory courses',
          'Juniors and seniors applying for Summer Undergraduate Research Fellowships',
          'Faculty members requesting sabbatical leave next semester',
          'Graduate teaching assistants grading midterm examinations',
        ],
        answer: 1,
        why: 'The speaker explicitly addresses juniors and seniors applying for Summer Undergraduate Research Fellowships.',
      },
      {
        q: 'What new expense category is covered by this year’s fellowship stipends?',
        options: [
          'Off-campus archival travel',
          'International conference registration for alumni',
          'Textbook vouchers for introductory courses',
          'Campus parking permits for commuter students',
        ],
        answer: 0,
        why: 'The speaker notes that fellowship stipends now cover off-campus archival travel in addition to laboratory consumables.',
      },
    ],
  },
];

const FALLBACK_ACADEMIC_TALK_LIST: ListeningAcademicTalkTask[] = [
  {
    id: 'lat-mock-1',
    title: 'Marine Biology: Bioluminescence in Deep-Pelagic Organisms',
    context: 'Marine Biology Lecture',
    speakerName: 'Professor Grant',
    speakerGender: 'male',
    level: 'upper-intermediate',
    topic: 'natural-sciences',
    script:
      'In the mesopelagic zone of the ocean—between two hundred and one thousand meters below the surface—sunlight fades almost completely. Yet over seventy-five percent of deep-sea organisms produce their own light through bioluminescence, a chemical reaction between a light-emitting compound called luciferin and an enzyme called luciferase. One fascinating adaptation is counter-illumination. Many midwater squid and lanternfish have photophores along their ventral, or underside, surfaces. By matching the intensity and wavelength of the faint downwelling sunlight from above, these creatures erase their own silhouettes when viewed by predators swimming beneath them.',
    questions: [
      {
        q: 'What is the main topic of the professor’s talk?',
        options: [
          'How deep-sea hydrothermal vents heat ocean water',
          'The chemical mechanism and defensive function of bioluminescence in deep-sea organisms',
          'Why coral reefs require shallow tropical sunlight to survive',
          'Methods used by marine biologists to tag migratory whales',
        ],
        answer: 1,
        why: 'The lecture explains how luciferin and luciferase produce light and how midwater organisms use counter-illumination for camouflage.',
      },
      {
        q: 'How does counter-illumination help midwater squid avoid predators?',
        options: [
          'It blinds approaching predators with a sudden bright flash.',
          'It attracts larger fish that chase away the squid’s predators.',
          'It matches faint sunlight from above to conceal the squid’s silhouette from below.',
          'It allows the squid to swim faster in cold water.',
        ],
        answer: 2,
        audioExcerpt:
          'Many midwater squid and lanternfish have photophores along their ventral, or underside, surfaces. By matching the intensity and wavelength of the faint downwelling sunlight from above, these creatures erase their own silhouettes when viewed by predators swimming beneath them.',
        why: 'The professor states that matching the intensity and wavelength of downwelling light erases their silhouette when viewed from below.',
      },
    ],
  },
  {
    id: 'lat-mock-2',
    title: 'Paleoclimatology: Dendrochronology & Volcanic Frost Rings',
    context: 'Earth & Climate Science Lecture',
    speakerName: 'Professor Vance',
    speakerGender: 'female',
    level: 'advanced',
    topic: 'natural-sciences',
    script:
      'When paleoclimatologists reconstruct temperature anomalies from thousands of years ago, high-elevation bristlecone pines offer an extraordinarily precise archive. Because these trees grow near the alpine timberline, their radial growth rings are acutely sensitive to summer warmth. Following major stratospheric volcanic eruptions—which inject sulfate aerosols that reflect solar radiation back into space—bristlecone pines often form "frost rings": zones of crushed, unlignified tracheid cells caused by sudden sub-freezing temperatures in the middle of the brief summer growing season.',
    questions: [
      {
        q: 'Why are high-elevation bristlecone pines particularly useful to paleoclimatologists?',
        options: [
          'They grow rapidly in tropical rainforest environments',
          'Their growth rings near the alpine timberline are highly sensitive to summer temperature variations',
          'Their bark absorbs volcanic ash directly from the soil',
          'They only produce growth rings once every decade',
        ],
        answer: 1,
        why: 'The professor explains that because bristlecone pines grow near the alpine timberline, their radial growth rings are acutely sensitive to summer warmth.',
      },
      {
        q: 'What causes a "frost ring" to form in a bristlecone pine?',
        options: [
          'Prolonged winter drought followed by heavy spring flooding',
          'Sub-freezing summer temperatures following a major stratospheric volcanic eruption',
          'Insect infestations that strip needles from the upper canopy',
          'Excessive ultraviolet radiation during solar flares',
        ],
        answer: 1,
        audioExcerpt:
          'Following major stratospheric volcanic eruptions—which inject sulfate aerosols that reflect solar radiation back into space—bristlecone pines often form "frost rings": zones of crushed, unlignified tracheid cells caused by sudden sub-freezing temperatures in the middle of the brief summer growing season.',
        why: 'Sulfate aerosols from major volcanic eruptions cool the atmosphere, causing sudden sub-freezing temperatures during the summer growing season.',
      },
    ],
  },
];

function getItemUniqueKey(item: any): string {
  if (!item) return '';
  return String(item.id || item.questionDocId || item.title || '').trim();
}

export function getExamUsedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem('toefl_exam_used_ids');
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function recordExamUsedId(itemOrId: any): void {
  if (typeof window === 'undefined' || !itemOrId) return;
  try {
    const existing = new Set(getExamUsedIds());
    const candidates =
      typeof itemOrId === 'string'
        ? [itemOrId]
        : [itemOrId.id, itemOrId.questionDocId, itemOrId.title, (itemOrId as any)._id].filter(Boolean);
    candidates.forEach((c) => {
      existing.add(String(c).trim());
      existing.add(String(c).trim().toLowerCase());
    });
    localStorage.setItem('toefl_exam_used_ids', JSON.stringify(Array.from(existing).slice(-1000)));
  } catch {}
}

export function getAllHistoricallySeenQuestionIds(): Set<string> {
  const set = new Set<string>();
  try {
    const completed = getCompletedQuestionIds();
    completed.forEach((id) => {
      set.add(id);
      set.add(id.toLowerCase());
    });
    const examUsed = getExamUsedIds();
    examUsed.forEach((id) => {
      set.add(id);
      set.add(id.toLowerCase());
    });
  } catch {}
  return set;
}

function isItemHistoricallySeen(item: any, seenSet: Set<string>): boolean {
  if (!item || seenSet.size === 0) return false;
  const id = item.id ? String(item.id).trim() : '';
  const docId = item.questionDocId ? String(item.questionDocId).trim() : '';
  const title = item.title ? String(item.title).trim() : '';
  if (id && (seenSet.has(id) || seenSet.has(id.toLowerCase()))) return true;
  if (docId && (seenSet.has(docId) || seenSet.has(docId.toLowerCase()))) return true;
  if (title && (seenSet.has(title) || seenSet.has(title.toLowerCase()))) return true;
  return false;
}

/**
 * Selects a question from the curated bank or fallback list while:
 * 1. Filtering out any question ID already in `usedQuestionIds` so Module 2 NEVER repeats Module 1
 * 2. Filtering out any question ID already practiced in section practice (`toefl_completed_question_ids`) or past exams (`toefl_exam_used_ids`) first, only falling back if all questions have been seen.
 */
function pickFromBankOrFallback<T>(
  taskTypeId: string,
  fallbackList: T[],
  usedQuestionIds: Set<string>,
  stage?: AdaptiveModuleStage,
  track?: AdaptiveTrack,
  historicallySeenIds?: Set<string>
): T {
  const loaded = getLoadedCuratedTasks(taskTypeId, 'all', 'all');
  const rawPool: any[] =
    Array.isArray(loaded) && loaded.length > 0 ? [...loaded, ...fallbackList] : [...fallbackList];

  // Safeguard 1: Never repeat Module 1 questions in Module 2 — filter out any question whose id is in usedQuestionIds
  const sessionUnused = rawPool.filter((item) => {
    const key = getItemUniqueKey(item);
    return key ? !usedQuestionIds.has(key) : true;
  });

  const sessionPool = sessionUnused.length > 0 ? sessionUnused : rawPool;

  // Safeguard 2: Prioritize questions unseen in section practice or past mock exams!
  const seenSet = historicallySeenIds || getAllHistoricallySeenQuestionIds();
  const unseenCandidates = sessionPool.filter((item) => !isItemHistoricallySeen(item, seenSet));

  // Prioritize unseen questions first, only falling back if all questions have been seen
  const candidatePool = unseenCandidates.length > 0 ? unseenCandidates : sessionPool;

  // If selecting for READING_MODULE_2 or LISTENING_MODULE_2, prefer difficulty matching the adaptive routing track
  let stageFilteredPool = candidatePool;
  if (stage === 'READING_MODULE_2' || stage === 'LISTENING_MODULE_2') {
    const preferredLevels =
      track === 'standard'
        ? ['intermediate', 'lower-intermediate']
        : ['advanced', 'upper-intermediate'];
    const levelMatches = candidatePool.filter((item) =>
      preferredLevels.includes(String(item?.level || '').toLowerCase())
    );
    if (levelMatches.length > 0) {
      stageFilteredPool = levelMatches;
    }
  }

  const chosenRaw = stageFilteredPool[Math.floor(Math.random() * stageFilteredPool.length)];
  const normalized = normalizeTaskData(chosenRaw, taskTypeId) as T;
  const chosenKey = getItemUniqueKey(normalized) || getItemUniqueKey(chosenRaw);
  if (chosenKey) {
    usedQuestionIds.add(chosenKey);
  }
  recordExamUsedId(normalized);
  return normalized;
}

async function getOrGenerateTaskForSlot<T>(
  taskTypeId: string,
  fallbackList: T[],
  usedQuestionIds: Set<string>,
  stage?: AdaptiveModuleStage,
  track?: AdaptiveTrack,
  historicallySeenIds?: Set<string>,
  forceFreshAi: boolean = false,
  targetLevel: string = 'intermediate',
  targetTopic: string = 'campus-life'
): Promise<T> {
  const seenIds = historicallySeenIds || getAllHistoricallySeenQuestionIds();
  const loaded = getLoadedCuratedTasks(taskTypeId, 'all', 'all');
  const rawPool: any[] =
    Array.isArray(loaded) && loaded.length > 0 ? [...loaded, ...fallbackList] : [...fallbackList];
  const sessionUnused = rawPool.filter((item) => {
    const key = getItemUniqueKey(item);
    return key ? !usedQuestionIds.has(key) : true;
  });
  const sessionPool = sessionUnused.length > 0 ? sessionUnused : rawPool;
  const unseenCandidates = sessionPool.filter((item) => !isItemHistoricallySeen(item, seenIds));

  // Determine if we should generate via AI:
  // 1. If forceFreshAi is true AND user has a provider key
  // 2. OR if unseen candidates in the curated bank are exhausted (unseenCandidates.length === 0) AND user has a provider key
  const shouldAttemptAi = (forceFreshAi || unseenCandidates.length === 0) && hasAnyProviderKey();

  if (shouldAttemptAi) {
    try {
      const resp = await callBackendGenerate(taskTypeId, targetLevel, targetTopic);
      if (resp && resp.success && resp.data && !resp.data.isFallback) {
        const normalized = normalizeTaskData(resp.data, taskTypeId) as T;
        const key = getItemUniqueKey(normalized);
        if (key && !usedQuestionIds.has(key)) {
          usedQuestionIds.add(key);
          recordExamUsedId(normalized);
          saveVerifiedQuestion({
            taskType: taskTypeId,
            level: targetLevel,
            topic: targetTopic,
            content: normalized,
            audioUrl: (normalized as any).audioUrl || null,
            audioClips: (normalized as any).audioClips || null,
            source: 'ai',
          }).catch(() => {});
          return normalized;
        }
      }
    } catch (err) {
      console.warn(`[ExamEngine] Live AI generation for slot ${taskTypeId} failed, falling back to curated bank:`, err);
    }
  }

  return pickFromBankOrFallback<T>(
    taskTypeId,
    fallbackList,
    usedQuestionIds,
    stage,
    track,
    seenIds
  );
}

export interface ExamTaskBundle {
  // READING_MODULE_1 (Routing Stage)
  completeWordsMod1: CompleteWordsTask;
  dailyLifeMod1: DailyLifeTask;
  readingMod1: ReadingPassageTask;
  // READING_MODULE_2 (Adaptive Stage)
  completeWordsMod2: CompleteWordsTask;
  dailyLifeMod2: DailyLifeTask;
  readingMod2: ReadingPassageTask;

  // LISTENING_MODULE_1 (Routing Stage)
  chooseResponseMod1: ListeningChooseResponseTask;
  listeningMod1: ListeningTask;
  announcementMod1: ListeningAnnouncementTask;
  academicTalkMod1: ListeningAcademicTalkTask;
  // LISTENING_MODULE_2 (Adaptive Stage)
  chooseResponseMod2: ListeningChooseResponseTask;
  listeningMod2: ListeningTask;
  announcementMod2: ListeningAnnouncementTask;
  academicTalkMod2: ListeningAcademicTalkTask;

  // Writing (3 tasks)
  buildSentence: BuildSentenceTask;
  writeEmail: WriteEmailTask;
  writing: AcademicDiscussionTask;

  // Speaking (2 tasks)
  listenRepeat: ListenRepeatTask;
  speaking: SpeakingInterviewTask;
}

export function pickRandomTasks(
  usedQuestionIds: Set<string>,
  readingTrack: AdaptiveTrack = 'higher',
  listeningTrack: AdaptiveTrack = 'higher'
): ExamTaskBundle {
  // READING_MODULE_1 (Routing Stage)
  const completeWordsMod1 = pickFromBankOrFallback<CompleteWordsTask>(
    'complete-words',
    CURATED_COMPLETE_WORDS,
    usedQuestionIds,
    'READING_MODULE_1'
  );
  const dailyLifeMod1 = pickFromBankOrFallback<DailyLifeTask>(
    'daily-life',
    FALLBACK_DAILY_LIFE_LIST,
    usedQuestionIds,
    'READING_MODULE_1'
  );
  const readingMod1 = pickFromBankOrFallback<ReadingPassageTask>(
    'reading-academic',
    CURATED_READING_PASSAGES,
    usedQuestionIds,
    'READING_MODULE_1'
  );

  // READING_MODULE_2 (Adaptive Stage — filters out all READING_MODULE_1 IDs in usedQuestionIds)
  const completeWordsMod2 = pickFromBankOrFallback<CompleteWordsTask>(
    'complete-words',
    CURATED_COMPLETE_WORDS,
    usedQuestionIds,
    'READING_MODULE_2',
    readingTrack
  );
  const dailyLifeMod2 = pickFromBankOrFallback<DailyLifeTask>(
    'daily-life',
    FALLBACK_DAILY_LIFE_LIST,
    usedQuestionIds,
    'READING_MODULE_2',
    readingTrack
  );
  const readingMod2 = pickFromBankOrFallback<ReadingPassageTask>(
    'reading-academic',
    CURATED_READING_PASSAGES,
    usedQuestionIds,
    'READING_MODULE_2',
    readingTrack
  );

  // LISTENING_MODULE_1 (Routing Stage)
  const chooseResponseMod1 = pickFromBankOrFallback<ListeningChooseResponseTask>(
    'listening-choose-response',
    FALLBACK_CHOOSE_RESPONSE_LIST,
    usedQuestionIds,
    'LISTENING_MODULE_1'
  );
  const listeningMod1 = pickFromBankOrFallback<ListeningTask>(
    'listening-dialogue',
    CURATED_LISTENING,
    usedQuestionIds,
    'LISTENING_MODULE_1'
  );
  const announcementMod1 = pickFromBankOrFallback<ListeningAnnouncementTask>(
    'listening-announcement',
    FALLBACK_ANNOUNCEMENT_LIST,
    usedQuestionIds,
    'LISTENING_MODULE_1'
  );
  const academicTalkMod1 = pickFromBankOrFallback<ListeningAcademicTalkTask>(
    'listening-academic-talk',
    FALLBACK_ACADEMIC_TALK_LIST,
    usedQuestionIds,
    'LISTENING_MODULE_1'
  );

  // LISTENING_MODULE_2 (Adaptive Stage — filters out all LISTENING_MODULE_1 IDs in usedQuestionIds)
  const chooseResponseMod2 = pickFromBankOrFallback<ListeningChooseResponseTask>(
    'listening-choose-response',
    FALLBACK_CHOOSE_RESPONSE_LIST,
    usedQuestionIds,
    'LISTENING_MODULE_2',
    listeningTrack
  );
  const listeningMod2 = pickFromBankOrFallback<ListeningTask>(
    'listening-dialogue',
    CURATED_LISTENING,
    usedQuestionIds,
    'LISTENING_MODULE_2',
    listeningTrack
  );
  const announcementMod2 = pickFromBankOrFallback<ListeningAnnouncementTask>(
    'listening-announcement',
    FALLBACK_ANNOUNCEMENT_LIST,
    usedQuestionIds,
    'LISTENING_MODULE_2',
    listeningTrack
  );
  const academicTalkMod2 = pickFromBankOrFallback<ListeningAcademicTalkTask>(
    'listening-academic-talk',
    FALLBACK_ACADEMIC_TALK_LIST,
    usedQuestionIds,
    'LISTENING_MODULE_2',
    listeningTrack
  );

  // Writing (3 tasks)
  const buildSentence = pickFromBankOrFallback<BuildSentenceTask>(
    'build-sentence',
    CURATED_BUILD_SENTENCES,
    usedQuestionIds
  );
  const writeEmail = pickFromBankOrFallback<WriteEmailTask>(
    'write-email',
    CURATED_WRITE_EMAILS,
    usedQuestionIds
  );
  const writing = pickFromBankOrFallback<AcademicDiscussionTask>(
    'academic-discussion',
    CURATED_ACADEMIC_DISCUSSIONS,
    usedQuestionIds
  );

  // Speaking (2 tasks)
  const listenRepeat = pickFromBankOrFallback<ListenRepeatTask>(
    'listen-repeat',
    CURATED_LISTEN_REPEAT,
    usedQuestionIds
  );
  const speaking = pickFromBankOrFallback<SpeakingInterviewTask>(
    'speaking-interview',
    CURATED_SPEAKING_INTERVIEWS,
    usedQuestionIds
  );

  return {
    completeWordsMod1,
    dailyLifeMod1,
    readingMod1,
    completeWordsMod2,
    dailyLifeMod2,
    readingMod2,
    chooseResponseMod1,
    listeningMod1,
    announcementMod1,
    academicTalkMod1,
    chooseResponseMod2,
    listeningMod2,
    announcementMod2,
    academicTalkMod2,
    buildSentence,
    writeEmail,
    writing,
    listenRepeat,
    speaking,
  };
}

export async function buildFullExamBundleAsync(
  usedQuestionIds: Set<string>,
  readingTrack: AdaptiveTrack = 'higher',
  listeningTrack: AdaptiveTrack = 'higher',
  forceFreshAi: boolean = false,
  onProgress?: (msg: string, completed: number, total: number) => void
): Promise<ExamTaskBundle> {
  const seenIds = getAllHistoricallySeenQuestionIds();
  let step = 0;
  const total = 19;

  const updateProgress = (label: string) => {
    step++;
    onProgress?.(`Preparing ${label} (${step}/${total})...`, step, total);
  };

  updateProgress('Reading Module 1 Complete Words');
  const completeWordsMod1 = await getOrGenerateTaskForSlot<CompleteWordsTask>(
    'complete-words',
    CURATED_COMPLETE_WORDS,
    usedQuestionIds,
    'READING_MODULE_1',
    undefined,
    seenIds,
    forceFreshAi,
    'intermediate',
    'campus-life'
  );

  updateProgress('Reading Module 1 Daily Life');
  const dailyLifeMod1 = await getOrGenerateTaskForSlot<DailyLifeTask>(
    'daily-life',
    FALLBACK_DAILY_LIFE_LIST,
    usedQuestionIds,
    'READING_MODULE_1',
    undefined,
    seenIds,
    forceFreshAi,
    'intermediate',
    'campus-life'
  );

  updateProgress('Reading Module 1 Academic Passage');
  const readingMod1 = await getOrGenerateTaskForSlot<ReadingPassageTask>(
    'reading-academic',
    CURATED_READING_PASSAGES,
    usedQuestionIds,
    'READING_MODULE_1',
    undefined,
    seenIds,
    forceFreshAi,
    'intermediate',
    'academic'
  );

  updateProgress('Reading Module 2 Complete Words');
  const completeWordsMod2 = await getOrGenerateTaskForSlot<CompleteWordsTask>(
    'complete-words',
    CURATED_COMPLETE_WORDS,
    usedQuestionIds,
    'READING_MODULE_2',
    readingTrack,
    seenIds,
    forceFreshAi,
    readingTrack === 'higher' ? 'advanced' : 'intermediate',
    'campus-life'
  );

  updateProgress('Reading Module 2 Daily Life');
  const dailyLifeMod2 = await getOrGenerateTaskForSlot<DailyLifeTask>(
    'daily-life',
    FALLBACK_DAILY_LIFE_LIST,
    usedQuestionIds,
    'READING_MODULE_2',
    readingTrack,
    seenIds,
    forceFreshAi,
    readingTrack === 'higher' ? 'advanced' : 'intermediate',
    'campus-life'
  );

  updateProgress('Reading Module 2 Academic Passage');
  const readingMod2 = await getOrGenerateTaskForSlot<ReadingPassageTask>(
    'reading-academic',
    CURATED_READING_PASSAGES,
    usedQuestionIds,
    'READING_MODULE_2',
    readingTrack,
    seenIds,
    forceFreshAi,
    readingTrack === 'higher' ? 'advanced' : 'intermediate',
    'academic'
  );

  updateProgress('Listening Module 1 Choose Response');
  const chooseResponseMod1 = await getOrGenerateTaskForSlot<ListeningChooseResponseTask>(
    'listening-choose-response',
    FALLBACK_CHOOSE_RESPONSE_LIST,
    usedQuestionIds,
    'LISTENING_MODULE_1',
    undefined,
    seenIds,
    forceFreshAi,
    'intermediate',
    'daily-conversation'
  );

  updateProgress('Listening Module 1 Dialogue');
  const listeningMod1 = await getOrGenerateTaskForSlot<ListeningTask>(
    'listening-dialogue',
    CURATED_LISTENING,
    usedQuestionIds,
    'LISTENING_MODULE_1',
    undefined,
    seenIds,
    forceFreshAi,
    'intermediate',
    'campus-conversation'
  );

  updateProgress('Listening Module 1 Announcement');
  const announcementMod1 = await getOrGenerateTaskForSlot<ListeningAnnouncementTask>(
    'listening-announcement',
    FALLBACK_ANNOUNCEMENT_LIST,
    usedQuestionIds,
    'LISTENING_MODULE_1',
    undefined,
    seenIds,
    forceFreshAi,
    'intermediate',
    'announcement'
  );

  updateProgress('Listening Module 1 Academic Talk');
  const academicTalkMod1 = await getOrGenerateTaskForSlot<ListeningAcademicTalkTask>(
    'listening-academic-talk',
    FALLBACK_ACADEMIC_TALK_LIST,
    usedQuestionIds,
    'LISTENING_MODULE_1',
    undefined,
    seenIds,
    forceFreshAi,
    'intermediate',
    'academic'
  );

  updateProgress('Listening Module 2 Choose Response');
  const chooseResponseMod2 = await getOrGenerateTaskForSlot<ListeningChooseResponseTask>(
    'listening-choose-response',
    FALLBACK_CHOOSE_RESPONSE_LIST,
    usedQuestionIds,
    'LISTENING_MODULE_2',
    listeningTrack,
    seenIds,
    forceFreshAi,
    listeningTrack === 'higher' ? 'advanced' : 'intermediate',
    'daily-conversation'
  );

  updateProgress('Listening Module 2 Dialogue');
  const listeningMod2 = await getOrGenerateTaskForSlot<ListeningTask>(
    'listening-dialogue',
    CURATED_LISTENING,
    usedQuestionIds,
    'LISTENING_MODULE_2',
    listeningTrack,
    seenIds,
    forceFreshAi,
    listeningTrack === 'higher' ? 'advanced' : 'intermediate',
    'campus-conversation'
  );

  updateProgress('Listening Module 2 Announcement');
  const announcementMod2 = await getOrGenerateTaskForSlot<ListeningAnnouncementTask>(
    'listening-announcement',
    FALLBACK_ANNOUNCEMENT_LIST,
    usedQuestionIds,
    'LISTENING_MODULE_2',
    listeningTrack,
    seenIds,
    forceFreshAi,
    listeningTrack === 'higher' ? 'advanced' : 'intermediate',
    'announcement'
  );

  updateProgress('Listening Module 2 Academic Talk');
  const academicTalkMod2 = await getOrGenerateTaskForSlot<ListeningAcademicTalkTask>(
    'listening-academic-talk',
    FALLBACK_ACADEMIC_TALK_LIST,
    usedQuestionIds,
    'LISTENING_MODULE_2',
    listeningTrack,
    seenIds,
    forceFreshAi,
    listeningTrack === 'higher' ? 'advanced' : 'intermediate',
    'academic'
  );

  updateProgress('Writing Build Sentence');
  const buildSentence = await getOrGenerateTaskForSlot<BuildSentenceTask>(
    'build-sentence',
    CURATED_BUILD_SENTENCES,
    usedQuestionIds,
    undefined,
    undefined,
    seenIds,
    forceFreshAi,
    'intermediate',
    'general'
  );

  updateProgress('Writing Write Email');
  const writeEmail = await getOrGenerateTaskForSlot<WriteEmailTask>(
    'write-email',
    CURATED_WRITE_EMAILS,
    usedQuestionIds,
    undefined,
    undefined,
    seenIds,
    forceFreshAi,
    'intermediate',
    'campus-communication'
  );

  updateProgress('Writing Academic Discussion');
  const writing = await getOrGenerateTaskForSlot<AcademicDiscussionTask>(
    'academic-discussion',
    CURATED_ACADEMIC_DISCUSSIONS,
    usedQuestionIds,
    undefined,
    undefined,
    seenIds,
    forceFreshAi,
    'advanced',
    'academic-discussion'
  );

  updateProgress('Speaking Listen and Repeat');
  const listenRepeat = await getOrGenerateTaskForSlot<ListenRepeatTask>(
    'listen-repeat',
    CURATED_LISTEN_REPEAT,
    usedQuestionIds,
    undefined,
    undefined,
    seenIds,
    forceFreshAi,
    'intermediate',
    'sentence-repetition'
  );

  updateProgress('Speaking Interview');
  const speaking = await getOrGenerateTaskForSlot<SpeakingInterviewTask>(
    'speaking-interview',
    CURATED_SPEAKING_INTERVIEWS,
    usedQuestionIds,
    undefined,
    undefined,
    seenIds,
    forceFreshAi,
    'intermediate',
    'interview'
  );

  return {
    completeWordsMod1,
    dailyLifeMod1,
    readingMod1,
    completeWordsMod2,
    dailyLifeMod2,
    readingMod2,
    chooseResponseMod1,
    listeningMod1,
    announcementMod1,
    academicTalkMod1,
    chooseResponseMod2,
    listeningMod2,
    announcementMod2,
    academicTalkMod2,
    buildSentence,
    writeEmail,
    writing,
    listenRepeat,
    speaking,
  };
}

export function buildExamBundleFromMockSet(
  mockSet: MockExamSet,
  readingTrack: AdaptiveTrack = 'higher',
  listeningTrack: AdaptiveTrack = 'higher'
): ExamTaskBundle {
  const rM1 = mockSet.modules.readingModule1;
  const rM2 =
    readingTrack === 'higher' ? mockSet.modules.readingModule2Hard : mockSet.modules.readingModule2Easy;
  const lM1 = mockSet.modules.listeningModule1;
  const lM2 =
    listeningTrack === 'higher'
      ? mockSet.modules.listeningModule2Hard
      : mockSet.modules.listeningModule2Easy;
  const w = mockSet.modules.writing;
  const s = mockSet.modules.speaking;

  return {
    completeWordsMod1: normalizeTaskData(rM1.completeWords, 'complete-words') as CompleteWordsTask,
    dailyLifeMod1: normalizeTaskData(rM1.dailyLife, 'daily-life') as DailyLifeTask,
    readingMod1: normalizeTaskData(rM1.readingPassage, 'reading-academic') as ReadingPassageTask,
    completeWordsMod2: normalizeTaskData(rM2.completeWords, 'complete-words') as CompleteWordsTask,
    dailyLifeMod2: normalizeTaskData(rM2.dailyLife, 'daily-life') as DailyLifeTask,
    readingMod2: normalizeTaskData(rM2.readingPassage, 'reading-academic') as ReadingPassageTask,
    chooseResponseMod1: normalizeTaskData(
      lM1.chooseResponse,
      'listening-choose-response'
    ) as ListeningChooseResponseTask,
    listeningMod1: normalizeTaskData(lM1.conversation, 'listening-dialogue') as ListeningTask,
    announcementMod1: normalizeTaskData(
      lM1.announcement,
      'listening-announcement'
    ) as ListeningAnnouncementTask,
    academicTalkMod1: normalizeTaskData(
      lM1.academicTalk,
      'listening-academic-talk'
    ) as ListeningAcademicTalkTask,
    chooseResponseMod2: normalizeTaskData(
      lM2.chooseResponse,
      'listening-choose-response'
    ) as ListeningChooseResponseTask,
    listeningMod2: normalizeTaskData(lM2.conversation, 'listening-dialogue') as ListeningTask,
    announcementMod2: normalizeTaskData(
      lM2.announcement,
      'listening-announcement'
    ) as ListeningAnnouncementTask,
    academicTalkMod2: normalizeTaskData(
      lM2.academicTalk,
      'listening-academic-talk'
    ) as ListeningAcademicTalkTask,
    buildSentence: normalizeTaskData(w.buildSentence, 'build-sentence') as BuildSentenceTask,
    writeEmail: normalizeTaskData(w.writeEmail, 'write-email') as WriteEmailTask,
    writing: normalizeTaskData(w.academicDiscussion, 'academic-discussion') as AcademicDiscussionTask,
    listenRepeat: normalizeTaskData(s.listenRepeat, 'listen-repeat') as ListenRepeatTask,
    speaking: normalizeTaskData(s.speakingInterview, 'speaking-interview') as SpeakingInterviewTask,
  };
}

/**
 * Full 2026 ETS TOEFL iBT® Exam Simulation Engine
 * Covers all 12 official task types in the 4-section order (Reading -> Listening -> Writing -> Speaking)
 * with Multistage Adaptive Module 1 (Routing Stage) -> Module 2 (Adaptive Stage) in Reading & Listening.
 */
export const ExamEngine: React.FC = () => {
  const [examMode, setExamMode] = useState<'official' | 'accelerated'>('official');
  const [isStarted, setIsStarted] = useState(false);
  const [isTestComplete, setIsTestComplete] = useState(false);

  // Full Mock Exam Sets Database state
  const [mockSets, setMockSets] = useState<MockExamSet[]>(() => CURATED_MOCK_EXAM_SETS);
  const [activeMockSet, setActiveMockSet] = useState<MockExamSet | null>(null);
  const [mockSetScores, setMockSetScores] = useState<Record<string, MockSetScoreSummary>>(() =>
    getMockSetScores()
  );
  const [viewingSavedReportSet, setViewingSavedReportSet] = useState<MockExamSet | null>(null);

  // AI Full Mock Set Generator state
  const [isGeneratingAiSet, setIsGeneratingAiSet] = useState(false);
  const [aiSetProgressText, setAiSetProgressText] = useState('');
  const [aiSetProgressStep, setAiSetProgressStep] = useState(0);
  const [aiSetProgressTotal, setAiSetProgressTotal] = useState(26);

  // Safeguard 1: Track used question IDs across the exam session so Module 2 NEVER repeats Module 1
  const usedQuestionIdsRef = useRef<Set<string>>(new Set());

  // Track Module 1 -> Module 2 adaptive routing track for Reading and Listening
  const [readingAdaptiveTrack, setReadingAdaptiveTrack] = useState<AdaptiveTrack>('higher');
  const [listeningAdaptiveTrack, setListeningAdaptiveTrack] = useState<AdaptiveTrack>('higher');

  // Fresh AI Exam options for Quick Randomized Mock Exam
  const [generateFreshAi, setGenerateFreshAi] = useState<boolean>(false);
  const [isPreparingExam, setIsPreparingExam] = useState<boolean>(false);
  const [prepProgressText, setPrepProgressText] = useState<string>('');
  const [prepProgressCount, setPrepProgressCount] = useState<number>(0);

  // Pick initial tasks from Mock Set #1 by default
  const [testTasks, setTestTasks] = useState<ExamTaskBundle>(() => {
    return buildExamBundleFromMockSet(CURATED_MOCK_EXAM_SETS[0], 'higher', 'higher');
  });

  // Sync static question bank shards and Full Mock Exam Sets database on mount
  useEffect(() => {
    syncCuratedQuestionBank().catch(() => {});
    const loadSets = () => {
      syncAndGetMockExamSets()
        .then((sets) => {
          setMockSets(sets);
        })
        .catch(() => {});
      setMockSetScores(getMockSetScores());
    };
    loadSets();
    window.addEventListener('toefl_mock_sets_updated', loadSets);
    window.addEventListener('toefl_exam_history_updated', loadSets);
    window.addEventListener('toefl_progress_reset', loadSets);
    return () => {
      window.removeEventListener('toefl_mock_sets_updated', loadSets);
      window.removeEventListener('toefl_exam_history_updated', loadSets);
      window.removeEventListener('toefl_progress_reset', loadSets);
    };
  }, []);

  // Real section scores and completion tracking
  const [sectionScores, setSectionScores] = useState<Record<'Reading' | 'Listening' | 'Speaking' | 'Writing', number>>({
    Reading: 0,
    Listening: 0,
    Writing: 0,
    Speaking: 0,
  });
  // Persist completed Full Mock Exam result into dedicated Mock Exam History (`toefl_exam_history`) when exam finishes
  const savedAttemptRef = useRef<boolean>(false);
  useEffect(() => {
    if (isTestComplete && !savedAttemptRef.current) {
      savedAttemptRef.current = true;
      const totalScore =
        sectionScores.Reading + sectionScores.Listening + sectionScores.Writing + sectionScores.Speaking;
      const overallBand = mockOverall(sectionScores);
      const cefr = getCefrFromBand6(overallBand);
      const setIdx = activeMockSet ? mockSets.findIndex((s) => s.id === activeMockSet.id) : -1;
      const setTitle = activeMockSet
        ? activeMockSet.title || (setIdx >= 0 ? `Mock Exam #${setIdx + 1}` : 'Full Mock Exam')
        : 'Quick Randomized Full Mock Exam';

      saveExamResult({
        setId: activeMockSet ? activeMockSet.id : `quick_mock_${Date.now()}`,
        setTitle,
        overallBand6: overallBand,
        cefrCode: cefr.code,
        cefrName: cefr.name,
        totalScore120: totalScore,
        sectionScores: {
          Reading: sectionScores.Reading,
          Listening: sectionScores.Listening,
          Writing: sectionScores.Writing,
          Speaking: sectionScores.Speaking,
        },
        readingTrack: readingAdaptiveTrack,
        listeningTrack: listeningAdaptiveTrack,
      });

      if (activeMockSet) {
        saveMockSetScore(
          activeMockSet.id,
          sectionScores,
          readingAdaptiveTrack,
          listeningAdaptiveTrack,
          overallBand,
          cefr.code,
          cefr.name
        );
        setMockSetScores(getMockSetScores());
      }
    } else if (!isTestComplete) {
      savedAttemptRef.current = false;
    }
  }, [isTestComplete, activeMockSet, mockSets, sectionScores, readingAdaptiveTrack, listeningAdaptiveTrack]);

  const routeModule = (section: 'Reading' | 'Listening', routedTrack: AdaptiveTrack) => {
    if (section === 'Reading') {
      setReadingAdaptiveTrack(routedTrack);
      if (!activeMockSet && routedTrack === 'higher') return;

        if (activeMockSet) {
          const rM2 =
            routedTrack === 'higher'
              ? activeMockSet.modules.readingModule2Hard
              : activeMockSet.modules.readingModule2Easy;
          setTestTasks({
            ...testTasks,
            completeWordsMod2: normalizeTaskData(rM2.completeWords, 'complete-words') as CompleteWordsTask,
            dailyLifeMod2: normalizeTaskData(rM2.dailyLife, 'daily-life') as DailyLifeTask,
            readingMod2: normalizeTaskData(rM2.readingPassage, 'reading-academic') as ReadingPassageTask,
          });
        } else {
          setTestTasks({
            ...testTasks,
            completeWordsMod2: pickFromBankOrFallback<CompleteWordsTask>(
              'complete-words',
              CURATED_COMPLETE_WORDS,
              usedQuestionIdsRef.current,
              'READING_MODULE_2',
              routedTrack
            ),
            dailyLifeMod2: pickFromBankOrFallback<DailyLifeTask>(
              'daily-life',
              FALLBACK_DAILY_LIFE_LIST,
              usedQuestionIdsRef.current,
              'READING_MODULE_2',
              routedTrack
            ),
            readingMod2: pickFromBankOrFallback<ReadingPassageTask>(
              'reading-academic',
              CURATED_READING_PASSAGES,
              usedQuestionIdsRef.current,
              'READING_MODULE_2',
              routedTrack
            ),
          });
        }
    } else {
      setListeningAdaptiveTrack(routedTrack);
      if (!activeMockSet && routedTrack === 'higher') return;

        if (activeMockSet) {
          const lM2 =
            routedTrack === 'higher'
              ? activeMockSet.modules.listeningModule2Hard
              : activeMockSet.modules.listeningModule2Easy;
          setTestTasks({
            ...testTasks,
            chooseResponseMod2: normalizeTaskData(
              lM2.chooseResponse,
              'listening-choose-response'
            ) as ListeningChooseResponseTask,
            listeningMod2: normalizeTaskData(lM2.conversation, 'listening-dialogue') as ListeningTask,
            announcementMod2: normalizeTaskData(
              lM2.announcement,
              'listening-announcement'
            ) as ListeningAnnouncementTask,
            academicTalkMod2: normalizeTaskData(
              lM2.academicTalk,
              'listening-academic-talk'
            ) as ListeningAcademicTalkTask,
          });
        } else {
          setTestTasks({
            ...testTasks,
            chooseResponseMod2: pickFromBankOrFallback<ListeningChooseResponseTask>(
              'listening-choose-response',
              FALLBACK_CHOOSE_RESPONSE_LIST,
              usedQuestionIdsRef.current,
              'LISTENING_MODULE_2',
              routedTrack
            ),
            listeningMod2: pickFromBankOrFallback<ListeningTask>(
              'listening-dialogue',
              CURATED_LISTENING,
              usedQuestionIdsRef.current,
              'LISTENING_MODULE_2',
              routedTrack
            ),
            announcementMod2: pickFromBankOrFallback<ListeningAnnouncementTask>(
              'listening-announcement',
              FALLBACK_ANNOUNCEMENT_LIST,
              usedQuestionIdsRef.current,
              'LISTENING_MODULE_2',
              routedTrack
            ),
            academicTalkMod2: pickFromBankOrFallback<ListeningAcademicTalkTask>(
              'listening-academic-talk',
              FALLBACK_ACADEMIC_TALK_LIST,
              usedQuestionIdsRef.current,
              'LISTENING_MODULE_2',
              routedTrack
            ),
          });
        }
      }
  };

  // Start a specific pre-built or AI-generated Full Mock Exam Set
  const handleStartMockSet = (mockSet: MockExamSet) => {
    setViewingSavedReportSet(null);
    setActiveMockSet(mockSet);
    setReadingAdaptiveTrack('higher');
    setListeningAdaptiveTrack('higher');
    setSectionScores({ Reading: 0, Listening: 0, Writing: 0, Speaking: 0 });
    const bundle = buildExamBundleFromMockSet(mockSet, 'higher', 'higher');
    setTestTasks(bundle);
    setIsTestComplete(false);
    setIsStarted(true);
  };

  // Generate & Save a brand-new Full Mock Exam Set via AI and add to the Lobby Database
  const handleGenerateAndSaveAiSet = async () => {
    if (isGeneratingAiSet) return;
    setIsGeneratingAiSet(true);
    setAiSetProgressStep(0);
    setAiSetProgressTotal(26);
    setAiSetProgressText('Generating Reading Module 1...');
    try {
      const nextNum = mockSets.length + 1;
      await generateAndSaveNewAiMockExamSet(nextNum, (msg, step, total) => {
        setAiSetProgressText(msg);
        setAiSetProgressStep(step);
        setAiSetProgressTotal(total);
      });
      const updatedSets = await syncAndGetMockExamSets();
      setMockSets(updatedSets);
    } catch (err) {
      console.error('[ExamEngine] Error generating new AI Mock Set:', err);
    } finally {
      setIsGeneratingAiSet(false);
      setAiSetProgressText('');
    }
  };

  // Quick Randomized Mock Exam (assembled from unseen questions across the question bank)
  const handleStartExam = async () => {
    setViewingSavedReportSet(null);
    setActiveMockSet(null);
    setIsPreparingExam(true);
    setPrepProgressText('Preparing exam questions...');
    setPrepProgressCount(0);
    try {
      usedQuestionIdsRef.current.clear();
      setReadingAdaptiveTrack('higher');
      setListeningAdaptiveTrack('higher');
      setSectionScores({ Reading: 0, Listening: 0, Writing: 0, Speaking: 0 });
      const bundle = await buildFullExamBundleAsync(
        usedQuestionIdsRef.current,
        'higher',
        'higher',
        generateFreshAi,
        (msg, completed) => {
          setPrepProgressText(msg);
          setPrepProgressCount(completed);
        }
      );
      setTestTasks(bundle);
      setIsTestComplete(false);
      setIsStarted(true);
    } catch (err) {
      console.error('[ExamEngine] Error preparing exam bundle:', err);
      usedQuestionIdsRef.current.clear();
      setTestTasks(pickRandomTasks(usedQuestionIdsRef.current, 'higher', 'higher'));
      setIsTestComplete(false);
      setIsStarted(true);
    } finally {
      setIsPreparingExam(false);
    }
  };

  const handleRetake = () => {
    usedQuestionIdsRef.current.clear();
    setActiveMockSet(null);
    setViewingSavedReportSet(null);
    setReadingAdaptiveTrack('higher');
    setListeningAdaptiveTrack('higher');
    setSectionScores({ Reading: 0, Listening: 0, Writing: 0, Speaking: 0 });
    setIsTestComplete(false);
    setIsStarted(false);
  };

  if (!isStarted) {
    // Viewing a saved score report for a completed Mock Exam Set
    if (viewingSavedReportSet && mockSetScores[viewingSavedReportSet.id]?.lastReport) {
      const saved = mockSetScores[viewingSavedReportSet.id];
      const rep = saved.lastReport;
      const rBand = convertScaledToBand6(rep.sectionScores.Reading, 'Reading');
      const lBand = convertScaledToBand6(rep.sectionScores.Listening, 'Listening');
      const wBand = convertScaledToBand6(rep.sectionScores.Writing, 'Writing');
      const sBand = convertScaledToBand6(rep.sectionScores.Speaking, 'Speaking');
      const isUpper = rep.readingTrack === 'higher' || rep.listeningTrack === 'higher';

      return (
        <div className="space-y-6 max-w-2xl mx-auto p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <button
              type="button"
              onClick={() => setViewingSavedReportSet(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-teal-800 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Mock Test Center</span>
            </button>
            <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200">
              Attempts: {saved.attemptsCount} · Best: Band {saved.bestBand6.toFixed(1)} ({saved.bestScore120}/120)
            </span>
          </div>

          <div className="text-center space-y-2 border-b border-slate-100 pb-5">
            <div className="w-12 h-12 bg-teal-100 text-teal-800 rounded-full flex items-center justify-center mx-auto">
              <Award className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">{viewingSavedReportSet.title}</h2>
            <p className="text-xs text-slate-500">
              Estimated Mock Test Scores · Completed{' '}
              {new Date(rep.completedAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
          </div>

          <div className="p-3.5 bg-emerald-50/90 border border-emerald-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
                <GitBranch className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  {isUpper
                    ? 'Adaptive Path: Routed to Upper-Tier Module 2 ✓'
                    : 'Adaptive Path: Standard Track'}
                </span>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white text-emerald-800 border border-emerald-200">
                Multistage Adaptive (Module 1 → Module 2)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-700 pt-1 border-t border-emerald-200/60">
              <div>
                <strong>Reading Path:</strong>{' '}
                {rep.readingTrack === 'higher'
                  ? 'Routed to Upper-Tier Module 2 ✓ (Higher Difficulty)'
                  : 'Standard Track (Module 2)'}
              </div>
              <div>
                <strong>Listening Path:</strong>{' '}
                {rep.listeningTrack === 'higher'
                  ? 'Routed to Upper-Tier Module 2 ✓ (Higher Difficulty)'
                  : 'Standard Track (Module 2)'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-slate-900 text-white rounded-xl text-center space-y-1">
              <div className="text-xs text-slate-300 font-semibold uppercase">Overall Band Score</div>
              <div className="text-3xl font-mono font-bold text-teal-400">
                Band {rep.overallBand6.toFixed(1)} / 6.0
              </div>
              <div className="text-xs text-slate-400 font-mono">{rep.totalScore120} / 120 Concordance Score</div>
            </div>
            <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl text-center space-y-1">
              <div className="text-xs text-teal-700 font-semibold uppercase">CEFR Level</div>
              <div className="text-xl font-bold text-teal-950">{rep.cefrCode} Mastery</div>
              <div className="text-xs text-teal-800 font-medium">{rep.cefrName}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-0.5">
              <div className="text-xs text-slate-500 font-medium">1. Reading</div>
              <div className="text-base font-mono font-bold text-teal-800">Band {rBand.toFixed(1)} / 6.0</div>
              <div className="text-[11px] font-mono text-slate-600">{rep.sectionScores.Reading} / 30 Scaled</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-0.5">
              <div className="text-xs text-slate-500 font-medium">2. Listening</div>
              <div className="text-base font-mono font-bold text-teal-800">Band {lBand.toFixed(1)} / 6.0</div>
              <div className="text-[11px] font-mono text-slate-600">{rep.sectionScores.Listening} / 30 Scaled</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-0.5">
              <div className="text-xs text-slate-500 font-medium">3. Writing</div>
              <div className="text-base font-mono font-bold text-teal-800">Band {wBand.toFixed(1)} / 6.0</div>
              <div className="text-[11px] font-mono text-slate-600">{rep.sectionScores.Writing} / 30 Scaled</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-0.5">
              <div className="text-xs text-slate-500 font-medium">4. Speaking</div>
              <div className="text-base font-mono font-bold text-teal-800">Band {sBand.toFixed(1)} / 6.0</div>
              <div className="text-[11px] font-mono text-slate-600">{rep.sectionScores.Speaking} / 30 Scaled</div>
            </div>
          </div>

          <div className="pt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => handleStartMockSet(viewingSavedReportSet)}
              className="px-6 py-2.5 text-xs font-semibold text-white bg-teal-800 hover:bg-teal-900 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-2 shadow-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retake This Mock Exam</span>
            </button>
          </div>
        </div>
      );
    }

    const completedCount = mockSets.filter((s) => Boolean(mockSetScores[s.id])).length;
    const unattemptedCount = Math.max(0, mockSets.length - completedCount);

    return (
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Lobby Hero & Database Summary Header */}
        <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                Adaptive mock tests · Timing and scores are estimates
              </div>
              <h2 className="text-2xl font-bold text-slate-900">TOEFL iBT® Full Mock Test Center</h2>
              <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
                Reading and Listening adapt after Module 1. Short sets draw extra questions from the practice bank, so you may recognize some items. Results are saved only in mock test history.
              </p>
            </div>

            {/* Timing Mode Toggle */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setExamMode('official')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer text-left flex items-center justify-between gap-3 ${
                  examMode === 'official'
                    ? 'bg-teal-800 text-white border-teal-800 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>⏱️ Standard simulation</span>
                <span className="font-mono text-[11px] opacity-85">~90m</span>
              </button>
              <button
                type="button"
                onClick={() => setExamMode('accelerated')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer text-left flex items-center justify-between gap-3 ${
                  examMode === 'accelerated'
                    ? 'bg-teal-800 text-white border-teal-800 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>⚡ Accelerated Practice Timing</span>
                <span className="font-mono text-[11px] opacity-85">~45m</span>
              </button>
            </div>
          </div>

          {/* Database Summary Bar & Action Controls */}
          <div className="p-4 bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 text-white rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-start sm:items-center gap-3">
              <div className="p-2.5 bg-teal-500/20 border border-teal-400/30 rounded-xl text-teal-300 shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm sm:text-base font-bold text-white flex items-center gap-2 flex-wrap">
                  <span>📚 Full Mock Exam Sets in Database: {mockSets.length} Sets Available</span>
                </div>
                <div className="text-xs text-teal-200/90 mt-0.5 flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 font-semibold text-[11px]">
                    🟢 {unattemptedCount} Unattempted
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-200 border border-teal-400/30 font-semibold text-[11px]">
                    ✅ {completedCount} Completed
                  </span>
                  <span className="text-slate-300 text-[11px]">
                    · Stored in IndexedDB &amp; Firestore (`mock_exam_sets`)
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleGenerateAndSaveAiSet}
                disabled={isGeneratingAiSet || isPreparingExam}
                className="px-4 py-2.5 text-xs font-bold bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 rounded-xl transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2 shadow-sm"
              >
                {isGeneratingAiSet ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating Set #{mockSets.length + 1}...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate &amp; Save New Full Mock Set (AI)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleStartExam}
                disabled={isGeneratingAiSet || isPreparingExam}
                className="px-4 py-2.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
              >
                {isPreparingExam ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Assembling ({prepProgressCount}/19)...</span>
                  </>
                ) : (
                  <>
                    <Shuffle className="w-4 h-4 text-teal-300" />
                    <span>Quick Randomized Mock Exam</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Live Progress Bar when Generating & Saving a New Full Mock Set via AI */}
          {isGeneratingAiSet && (
            <div className="p-4 bg-teal-50/90 border border-teal-200 rounded-xl space-y-2 animate-in fade-in">
              <div className="flex items-center justify-between text-xs font-bold text-teal-950">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-700" />
                  <span>{aiSetProgressText || 'Generating Full Mock Exam Set via AI...'}</span>
                </div>
                <span className="font-mono text-teal-800">
                  {aiSetProgressStep} / {aiSetProgressTotal} Modules
                </span>
              </div>
              <div className="w-full bg-teal-200/60 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-teal-600 to-emerald-500 h-2.5 rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(5, Math.round((aiSetProgressStep / Math.max(1, aiSetProgressTotal)) * 100))}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-teal-800">
                Generating Reading Module 1 → Reading Module 2 (Hard &amp; Easy) → Listening Module 1 → Listening Module 2 (Hard &amp; Easy) → Writing &amp; Speaking, and saving permanently to database...
              </p>
            </div>
          )}

          {/* Live Progress Bar for Quick Randomized Mock Exam */}
          {isPreparingExam && (
            <div className="p-4 bg-slate-50 border border-teal-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-teal-900">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-700" />
                  <span>{prepProgressText || 'Preparing randomized exam tasks...'}</span>
                </div>
                <span className="font-mono text-teal-700">{prepProgressCount} / 19</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-teal-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${Math.round((prepProgressCount / 19) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Grid of Available Full Mock Exam Sets */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Available Full-Length Mock Exam Sets ({mockSets.length})
              </h3>
              {hasAnyProviderKey() && (
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={generateFreshAi}
                    onChange={(e) => setGenerateFreshAi(e.target.checked)}
                    disabled={isPreparingExam}
                    className="w-3.5 h-3.5 text-teal-600 rounded border-slate-300 cursor-pointer"
                  />
                  <span>Use live AI for Quick Randomized Mock</span>
                </label>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {mockSets.map((set, idx) => {
                const scoreSummary = mockSetScores[set.id];
                const isCompleted = Boolean(scoreSummary);
                const isAiSet = set.source === 'ai_generated';
                const readingTitle = set.modules?.readingModule1?.readingPassage?.title || 'Academic Reading';
                const lectureTitle = set.modules?.listeningModule1?.academicTalk?.title || 'Academic Lecture';

                return (
                  <div
                    key={set.id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between space-y-4 transition-all shadow-2xs hover:shadow-md ${
                      isCompleted
                        ? 'bg-emerald-50/30 border-emerald-200'
                        : 'bg-white border-slate-200 hover:border-teal-300'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Top Badges: Set Number + Source Badge */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-md text-xs font-extrabold bg-slate-900 text-white font-mono">
                          SET #{idx + 1}
                        </span>
                        {isAiSet ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-900 border border-purple-200">
                            <Sparkles className="w-3 h-3 text-purple-700" />
                            <span>AI-Generated Set</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                            <ShieldCheck className="w-3 h-3 text-teal-700" />
                            <span>Built-in Official-Style Set</span>
                          </span>
                        )}
                      </div>

                      {/* Set Title */}
                      <h4 className="text-sm font-bold text-slate-900 leading-snug">{set.title}</h4>

                      {/* Section Breakdown */}
                      <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5 text-[11px] text-slate-600">
                        <div className="font-semibold text-slate-800">
                          Reading (Mod 1 &amp; Adaptive Mod 2 · {examMode === 'official' ? '30m' : '15m'}) · Listening (Mod 1 &amp; Adaptive Mod 2 · {examMode === 'official' ? '29m' : '15m'}) · Writing ({examMode === 'official' ? '23m' : '10m'}) · Speaking ({examMode === 'official' ? '8m' : '5m'})
                        </div>
                        <div className="text-[10px] text-slate-500 truncate" title={readingTitle}>
                          📖 {readingTitle}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate" title={lectureTitle}>
                          🎧 {lectureTitle}
                        </div>
                      </div>

                      {/* Completion Status Pill */}
                      {isCompleted && scoreSummary ? (
                        <div className="p-2.5 bg-emerald-100/80 border border-emerald-300 rounded-xl text-xs font-bold text-emerald-950 flex items-center justify-between">
                          <span>
                            ✅ Completed — Best Score: Band {scoreSummary.bestBand6.toFixed(1)} / 6.0 (
                            {scoreSummary.bestScore120}/120 · CEFR {scoreSummary.bestCefr})
                          </span>
                        </div>
                      ) : (
                        <div className="p-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 flex items-center justify-between">
                          <span>🟢 Unattempted — Ready</span>
                          <span className="text-[10px] font-mono text-slate-500">12 Tasks · 4 Sections</span>
                        </div>
                      )}
                    </div>

                    {/* Card Action Buttons */}
                    <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                      {!isCompleted ? (
                        <button
                          type="button"
                          onClick={() => handleStartMockSet(set)}
                          disabled={isGeneratingAiSet || isPreparingExam}
                          className="w-full py-2.5 px-4 bg-teal-800 hover:bg-teal-900 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center gap-2 shadow-xs"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Start Mock Exam</span>
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartMockSet(set)}
                            disabled={isGeneratingAiSet || isPreparingExam}
                            className="py-2 px-3 bg-teal-800 hover:bg-teal-900 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-2xs"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Retake Exam</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewingSavedReportSet(set)}
                            className="py-2 px-3 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                          >
                            <BarChart3 className="w-3.5 h-3.5 text-teal-700" />
                            <span>Score Report</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isTestComplete) {
    const totalScore =
      sectionScores.Reading + sectionScores.Listening + sectionScores.Writing + sectionScores.Speaking;
    const readingBand = convertScaledToBand6(sectionScores.Reading, 'Reading');
    const listeningBand = convertScaledToBand6(sectionScores.Listening, 'Listening');
    const writingBand = convertScaledToBand6(sectionScores.Writing, 'Writing');
    const speakingBand = convertScaledToBand6(sectionScores.Speaking, 'Speaking');
    const overallBand = mockOverall(sectionScores);
    const cefr = getCefrFromBand6(overallBand);
    const isUpperTierOverall =
      readingAdaptiveTrack === 'higher' || listeningAdaptiveTrack === 'higher';

    return (
      <div className="space-y-6 max-w-2xl mx-auto p-6 bg-white border border-slate-200 rounded-2xl shadow-sm">
        <div className="text-center space-y-2 border-b border-slate-100 pb-5">
          <div className="w-12 h-12 bg-teal-100 text-teal-800 rounded-full flex items-center justify-center mx-auto">
            <Award className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Estimated Mock Test Scores</h2>
          {activeMockSet && (
            <div className="text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full inline-block">
              {activeMockSet.title}
            </div>
          )}
          <p className="text-xs text-slate-500">
            Dual Reporting: 1.0–6.0 Band Scale, CEFR Level &amp; 0–120 Concordance Score
          </p>
        </div>

        {/* Multistage Adaptive Routing Path Banner */}
        <div className="p-3.5 bg-emerald-50/90 border border-emerald-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
              <GitBranch className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                {isUpperTierOverall
                  ? 'Adaptive Path: Routed to Upper-Tier Module 2 ✓'
                  : 'Adaptive Path: Standard Track'}
              </span>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white text-emerald-800 border border-emerald-200">
              Multistage Adaptive (Module 1 → Module 2)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-700 pt-1 border-t border-emerald-200/60">
            <div>
              <strong>Reading Path:</strong>{' '}
              {readingAdaptiveTrack === 'higher'
                ? 'Adaptive Path: Routed to Upper-Tier Module 2 ✓ (Higher Difficulty Track)'
                : 'Adaptive Path: Standard Track (Module 2)'}
            </div>
            <div>
              <strong>Listening Path:</strong>{' '}
              {listeningAdaptiveTrack === 'higher'
                ? 'Adaptive Path: Routed to Upper-Tier Module 2 ✓ (Higher Difficulty Track)'
                : 'Adaptive Path: Standard Track (Module 2)'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-slate-900 text-white rounded-xl text-center space-y-1">
            <div className="text-xs text-slate-300 font-semibold uppercase">Overall Band Score</div>
            <div className="text-3xl font-mono font-bold text-teal-400">Band {overallBand.toFixed(1)} / 6.0</div>
            <div className="text-xs text-slate-400 font-mono">{totalScore} / 120 Concordance Score</div>
          </div>
          <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl text-center space-y-1">
            <div className="text-xs text-teal-700 font-semibold uppercase">CEFR Level</div>
            <div className="text-xl font-bold text-teal-950">{cefr.code} Mastery</div>
            <div className="text-xs text-teal-800 font-medium">{cefr.name}</div>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
            4 Section Band Scores (1.0–6.0) &amp; 0–30 Scaled Breakdown
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-0.5">
              <div className="text-xs text-slate-500 font-medium">1. Reading</div>
              <div className="text-base font-mono font-bold text-teal-800">Band {readingBand.toFixed(1)} / 6.0</div>
              <div className="text-[11px] font-mono text-slate-600">{sectionScores.Reading} / 30 Scaled</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-0.5">
              <div className="text-xs text-slate-500 font-medium">2. Listening</div>
              <div className="text-base font-mono font-bold text-teal-800">Band {listeningBand.toFixed(1)} / 6.0</div>
              <div className="text-[11px] font-mono text-slate-600">{sectionScores.Listening} / 30 Scaled</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-0.5">
              <div className="text-xs text-slate-500 font-medium">3. Writing</div>
              <div className="text-base font-mono font-bold text-teal-800">Band {writingBand.toFixed(1)} / 6.0</div>
              <div className="text-[11px] font-mono text-slate-600">{sectionScores.Writing} / 30 Scaled</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-0.5">
              <div className="text-xs text-slate-500 font-medium">4. Speaking</div>
              <div className="text-base font-mono font-bold text-teal-800">Band {speakingBand.toFixed(1)} / 6.0</div>
              <div className="text-[11px] font-mono text-slate-600">{sectionScores.Speaking} / 30 Scaled</div>
            </div>
          </div>
        </div>

        <div className="pt-4 flex justify-center gap-3">
          {activeMockSet && (
            <button
              onClick={() => handleStartMockSet(activeMockSet)}
              className="px-5 py-2.5 text-sm font-semibold text-teal-900 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl transition-colors cursor-pointer"
            >
              🔄 Retake This Set
            </button>
          )}
          <button
            onClick={handleRetake}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-teal-800 hover:bg-teal-900 rounded-xl transition-colors cursor-pointer shadow-sm"
          >
            Return to Mock Test Center
          </button>
        </div>
      </div>
    );
  }

  return (
    <MockRun
      bundle={testTasks}
      accelerated={examMode === 'accelerated'}
      onRoute={routeModule}
      onExit={handleRetake}
      onFinish={(scores) => {
        setSectionScores(scores);
        setIsTestComplete(true);
      }}
    />
  );
};

function mockOverall(scores: Record<'Reading' | 'Listening' | 'Writing' | 'Speaking', number>) {
  const bands = (Object.keys(scores) as (keyof typeof scores)[]).map(section =>
    convertScaledToBand6(scores[section], section)
  );
  return Math.round(bands.reduce((sum, band) => sum + band, 0) / 2) / 2;
}

export const MockTestView = ExamEngine;
export default ExamEngine;
