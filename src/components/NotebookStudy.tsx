import React, { useState, useMemo } from 'react';
import { COMPREHENSIVE_STUDY_MODULES } from '../data/curated-study-notes';
import { EXAM_SECTIONS } from '../data/exam-data';
import type { UserProgress } from '../types';
import { toggleMasterTopic, savePersonalNote } from '../utils/storage';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Edit3,
  Save,
  Headphones,
  FileText,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

type OfficialTopic = (typeof EXAM_SECTIONS)[number]['topics'][number];

// Map each study module to its exact relevant topics in EXAM_SECTIONS (no cross-tab bleed)
const MODULE_TOPIC_MAPPING: Record<string, Array<{ sectionId: string; topicId: string }>> = {
  'course-1-foundations': [
    { sectionId: 'fundamentals', topicId: 'introduction' },
    { sectionId: 'fundamentals', topicId: 'llm-basics' },
    { sectionId: 'fundamentals', topicId: 'gemini-vs-gemma' },
  ],
  'course-2-landscape': [
    { sectionId: 'google-cloud-offerings', topicId: 'training-data' },
    { sectionId: 'business-strategies', topicId: 'data-quality' },
    { sectionId: 'fundamentals', topicId: 'model-limitations' },
    { sectionId: 'business-strategies', topicId: 'human-in-the-loop' },
    { sectionId: 'google-cloud-offerings', topicId: 'security-services' },
  ],
  'course-3-techniques': [
    { sectionId: 'google-cloud-offerings', topicId: 'hardware-compute' },
    { sectionId: 'google-cloud-offerings', topicId: 'models' },
    { sectionId: 'google-cloud-offerings', topicId: 'vertex-ai-overview' },
    { sectionId: 'google-cloud-offerings', topicId: 'vertex-ai-studio' },
    { sectionId: 'google-cloud-offerings', topicId: 'vertex-vs-google-ai-studio' },
    { sectionId: 'google-cloud-offerings', topicId: 'vertex-search-grounding' },
    { sectionId: 'google-cloud-offerings', topicId: 'grounding-rag' },
    { sectionId: 'improve-output', topicId: 'fine-tuning-approaches' },
    { sectionId: 'improve-output', topicId: 'evaluation-methods' },
    { sectionId: 'improve-output', topicId: 'sampling-parameters' },
    { sectionId: 'business-strategies', topicId: 'cost-optimization' },
  ],
  'course-4-work': [
    { sectionId: 'google-cloud-offerings', topicId: 'gemini-workspace' },
    { sectionId: 'google-cloud-offerings', topicId: 'agentspace' },
    { sectionId: 'fundamentals', topicId: 'prompting-techniques' },
    { sectionId: 'improve-output', topicId: 'overview' },
  ],
  'course-5-organization': [
    { sectionId: 'google-cloud-offerings', topicId: 'agent-builder' },
    { sectionId: 'google-cloud-offerings', topicId: 'agents-applications' },
    { sectionId: 'google-cloud-offerings', topicId: 'engagement-suite' },
    { sectionId: 'google-cloud-offerings', topicId: 'security' },
    { sectionId: 'business-strategies', topicId: 'responsible-ai' },
    { sectionId: 'business-strategies', topicId: 'overview' },
  ],
};

interface NotebookStudyProps {
  progress: UserProgress;
  onProgressUpdate: (updated: UserProgress) => void;
}

export const NotebookStudy: React.FC<NotebookStudyProps> = ({
  progress,
  onProgressUpdate,
}) => {
  const [selectedModuleId, setSelectedModuleId] = useState<string>('course-1-foundations');
  const [viewMode, setViewMode] = useState<'notes' | 'officialQA'>('notes');
  const [editingNote, setEditingNote] = useState<boolean>(false);
  const [noteText, setNoteText] = useState<string>('');
  const [showAudioEmbed, setShowAudioEmbed] = useState<boolean>(false);

  const activeIndex = Math.max(
    0,
    COMPREHENSIVE_STUDY_MODULES.findIndex((m) => m.id === selectedModuleId)
  );
  const activeModule = COMPREHENSIVE_STUDY_MODULES[activeIndex] || COMPREHENSIVE_STUDY_MODULES[0];
  const prevModule = activeIndex > 0 ? COMPREHENSIVE_STUDY_MODULES[activeIndex - 1] : null;
  const nextModule =
    activeIndex < COMPREHENSIVE_STUDY_MODULES.length - 1
      ? COMPREHENSIVE_STUDY_MODULES[activeIndex + 1]
      : null;
  const isMastered = progress.masteredTopicIds.includes(activeModule.id);

  const handleSelectModule = (moduleId: string) => {
    setSelectedModuleId(moduleId);
    setEditingNote(false);
    setShowAudioEmbed(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Deduplicate questions across topics within the active module
  const filteredOfficialTopics: OfficialTopic[] = useMemo(() => {
    const mappings = MODULE_TOPIC_MAPPING[activeModule.id] || [];
    const seenQuestions = new Set<string>();
    const result: OfficialTopic[] = [];

    for (const { sectionId, topicId } of mappings) {
      const section = EXAM_SECTIONS.find((s) => s.id === sectionId);
      const topic = section?.topics.find((t) => t.id === topicId);
      if (!topic || !topic.studyQA || topic.studyQA.length === 0) continue;

      const uniqueQA = topic.studyQA.filter((qa) => {
        const key = qa.question.trim().toLowerCase();
        if (seenQuestions.has(key)) return false;
        seenQuestions.add(key);
        return true;
      });

      if (uniqueQA.length > 0) {
        result.push({ ...topic, studyQA: uniqueQA });
      }
    }

    return result;
  }, [activeModule.id]);

  const handleToggleMastered = () => {
    const nowMastered = toggleMasterTopic(activeModule.id);
    const updatedIds = nowMastered
      ? [...progress.masteredTopicIds, activeModule.id]
      : progress.masteredTopicIds.filter((id) => id !== activeModule.id);
    onProgressUpdate({ ...progress, masteredTopicIds: updatedIds });
  };

  const handleSaveNote = () => {
    savePersonalNote(activeModule.id, noteText);
    const updatedNotes = { ...progress.notes, [activeModule.id]: noteText };
    onProgressUpdate({ ...progress, notes: updatedNotes });
    setEditingNote(false);
  };

  const currentSavedNote = progress.notes[activeModule.id] || '';

  return (
    <div className="space-y-6">
      {/* Top Banner Card (Retro Machine Bezel) */}
      <div className="retro-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="pixel-badge pixel-badge-blue">
                STAGE STUDY MODE
              </span>
              <span className="font-['Courier_Prime'] text-xs text-zinc-500">
                Google Cloud Skills Boost Curriculum
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-sans text-zinc-900 mt-1 flex items-center gap-2">
              <span>🕹️</span> Field Study Modules & Blueprint
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 mt-1">
              Detailed, point-wise study guides matching the 5 official courses. Switch to Official Q&A for verified exam solutions.
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-lg border-2 border-zinc-900 bg-zinc-100 text-xs font-['Courier_Prime']">
            <button
              onClick={() => setViewMode('notes')}
              className={`px-3 py-1.5 rounded font-bold cursor-pointer transition-all border ${
                viewMode === 'notes'
                  ? 'bg-emerald-700 text-white border-zinc-900 shadow-[1px_1px_0px_#18181B]'
                  : 'border-transparent text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Detailed Notes
            </button>
            <button
              onClick={() => setViewMode('officialQA')}
              className={`px-3 py-1.5 rounded font-bold cursor-pointer transition-all border ${
                viewMode === 'officialQA'
                  ? 'bg-blue-600 text-white border-zinc-900 shadow-[1px_1px_0px_#18181B]'
                  : 'border-transparent text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Official Q&A
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Cartridge Sidebar + Notebook Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: 5 Courses Navigation (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="retro-card p-4 space-y-2">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-2 mb-2">
              <span className="font-['Silkscreen'] text-[10px] uppercase font-bold text-zinc-600">
                COURSE STAGES (1 - 5)
              </span>
              <span className="font-['Courier_Prime'] text-[10px] text-zinc-400">
                SELECT CARTRIDGE
              </span>
            </div>

            <div className="space-y-2">
              {COMPREHENSIVE_STUDY_MODULES.map((mod, idx) => {
                const isSelected = mod.id === selectedModuleId;
                const mastered = progress.masteredTopicIds.includes(mod.id);

                return (
                  <button
                    key={mod.id}
                    onClick={() => handleSelectModule(mod.id)}
                    className={`w-full text-left p-3 rounded-lg border-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-zinc-900 text-white border-zinc-900 shadow-[3px_3px_0px_#52525B]'
                        : 'bg-white hover:bg-zinc-50 text-zinc-900 border-zinc-900 shadow-[2px_2px_0px_#18181B]'
                    }`}
                  >
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between">
                        <span
                          className={`font-['Silkscreen'] text-[9px] uppercase font-bold tracking-wider ${
                            isSelected ? 'text-emerald-400' : 'text-zinc-600'
                          }`}
                        >
                          STAGE 0{idx + 1}
                        </span>
                        <div className="flex items-center gap-2">
                          {mastered && (
                            <span className="pixel-badge pixel-badge-green text-[8px] py-0">
                              ✓ PASS
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-['Courier_Prime'] flex items-center gap-1 ${
                              isSelected ? 'text-zinc-300' : 'text-zinc-500'
                            }`}
                          >
                            <Clock className="w-2.5 h-2.5" />
                            {mod.estimatedReadTime}
                          </span>
                        </div>
                      </div>

                      <h4
                        className={`font-sans text-xs sm:text-sm font-bold mt-0.5 truncate ${
                          isSelected ? 'text-white' : 'text-zinc-950'
                        }`}
                      >
                        {mod.courseTitle.replace(/^(Course|Module) \d:\s*/, '')}
                      </h4>

                      <span
                        className={`text-[10px] font-['Courier_Prime'] block mt-1 ${
                          isSelected ? 'text-zinc-400' : 'text-zinc-500'
                        }`}
                      >
                        {mod.domainMapping}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Retro Machine Strategy Box */}
          <div className="retro-card-sm p-3.5 bg-amber-50/80 border-2 border-zinc-900 space-y-1.5">
            <div className="flex items-center gap-1.5 text-amber-950 font-bold font-['Silkscreen'] text-[9px] uppercase">
              <span>💡</span>
              <span>EXAM BLUEPRINT STRATEGY</span>
            </div>
            <p className="text-xs text-amber-950 leading-relaxed font-sans">
              Focus on understanding <strong>trade-offs</strong> (e.g. RAG vs Fine-tuning, Gemini vs Gemma, Vertex AI Studio (Agent Studio on Gemini Enterprise Agent Platform) vs Google AI Studio). The questions are 100% scenario-based!
            </p>
          </div>
        </div>

        {/* Right Area: Module Details Sheet (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {viewMode === 'notes' && (
            <div className="retro-card p-6 sm:p-8 space-y-6">
              {/* Header Info */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-zinc-900 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="pixel-badge pixel-badge-blue">
                      {activeModule.domainMapping}
                    </span>
                    <span className="text-xs text-zinc-500 font-['Courier_Prime'] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {activeModule.estimatedReadTime} read
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-black font-sans text-zinc-950 mt-2">
                    {activeModule.courseTitle}
                  </h2>
                </div>

                <button
                  onClick={handleToggleMastered}
                  className={`retro-btn px-3 py-1.5 text-xs font-['Courier_Prime'] font-bold border-2 transition-all cursor-pointer ${
                    isMastered
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-600'
                      : 'bg-white text-zinc-900 border-zinc-900'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{isMastered ? 'Mastered ✓' : 'Mark as Mastered'}</span>
                </button>
              </div>

              {/* Module Overview with clean retro accent border */}
              <div className="p-4 rounded-lg bg-zinc-50 border-2 border-zinc-900 border-l-4 border-l-blue-600 text-sm sm:text-base text-zinc-800 leading-relaxed font-sans shadow-[2px_2px_0px_#18181B]">
                <strong className="text-zinc-950 font-bold">Executive Summary:</strong> {activeModule.moduleOverview}
              </div>

              {/* Official Course Audio Podcast & Slide Deck Hub */}
              {(activeModule.audioDriveUrl || activeModule.slideDeckUrl) && (
                <div className="p-3 sm:p-3.5 rounded-xl bg-white border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] space-y-2.5">
                  {/* 2 High-Contrast Direct Drive Link Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeModule.audioDriveUrl && (
                      <a
                        href={activeModule.audioDriveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ backgroundColor: '#047857', color: '#FFFFFF' }}
                        className="w-full flex items-center justify-between px-4 py-2.5 rounded-lg font-bold text-xs sm:text-sm border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] hover:opacity-95 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 text-white font-bold">
                          <span className="w-7 h-7 rounded bg-emerald-950/50 border border-emerald-300 flex items-center justify-center shrink-0">
                            <Headphones className="w-4 h-4 text-white" />
                          </span>
                          <span className="text-white font-bold tracking-tight">Listen to Podcast (Drive)</span>
                        </span>
                        <ExternalLink className="w-4 h-4 text-white shrink-0 ml-2" />
                      </a>
                    )}

                    {activeModule.slideDeckUrl && (
                      <a
                        href={activeModule.slideDeckUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ backgroundColor: '#1D4ED8', color: '#FFFFFF' }}
                        className="w-full flex items-center justify-between px-4 py-2.5 rounded-lg font-bold text-xs sm:text-sm border-2 border-zinc-900 shadow-[2px_2px_0px_#18181B] hover:opacity-95 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 text-white font-bold">
                          <span className="w-7 h-7 rounded bg-blue-950/50 border border-blue-300 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4 text-white" />
                          </span>
                          <span className="text-white font-bold tracking-tight">View Slide Deck (PDF)</span>
                        </span>
                        <ExternalLink className="w-4 h-4 text-white shrink-0 ml-2" />
                      </a>
                    )}
                  </div>

                  {/* Collapsible Embedded Audio Preview */}
                  {activeModule.audioEmbedUrl && (
                    <div>
                      <button
                        onClick={() => setShowAudioEmbed((prev) => !prev)}
                        className="w-full flex items-center justify-between px-3.5 py-2 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-900 border-2 border-zinc-900 text-xs font-['Courier_Prime'] font-bold transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-zinc-900 font-bold">
                          <span className="text-sm">🎙️</span>
                          <span>{showAudioEmbed ? 'Hide Embedded Audio Player' : 'Embedded Audio Player (Optional)'}</span>
                        </span>
                        {showAudioEmbed ? (
                          <ChevronUp className="w-4 h-4 text-zinc-900 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-zinc-900 shrink-0" />
                        )}
                      </button>

                      {showAudioEmbed && (
                        <div className="mt-2.5 rounded-xl overflow-hidden border-2 border-zinc-900 bg-zinc-950 p-1">
                          <iframe
                            src={activeModule.audioEmbedUrl}
                            title={`${activeModule.courseTitle} Audio Preview`}
                            className="w-full h-[160px] border-0 rounded-lg bg-zinc-900"
                            allow="autoplay"
                            loading="lazy"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Point-wise Subtopics */}
              <div className="space-y-6">
                {activeModule.subtopics.map((sub, sIdx) => (
                  <div key={sIdx} className="space-y-3">
                    <h3 className="font-sans font-bold text-base sm:text-lg text-zinc-900 pb-1 border-b-2 border-zinc-200 flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-sm bg-zinc-900"></span>
                      {sub.subtopicTitle}
                    </h3>

                    {/* Point-wise items */}
                    <div className="space-y-3 pl-2 sm:pl-3">
                      {sub.points.map((pt, pIdx) => (
                        <div key={pIdx} className="space-y-1.5">
                          <div className="text-sm sm:text-base text-zinc-900 font-sans leading-relaxed">
                            <strong className="text-zinc-950 font-bold">• {pt.term}:</strong>{' '}
                            {pt.explanation}
                          </div>

                          {pt.subPoints && pt.subPoints.length > 0 && (
                            pt.subPointsOrdered ? (
                              <ol className="ml-5 sm:ml-6 space-y-1.5 list-decimal text-sm text-zinc-800 font-sans leading-relaxed">
                                {pt.subPoints.map((sp, spIdx) => {
                                  const colonIdx = sp.indexOf(':');
                                  const hasLabel = colonIdx > 0 && colonIdx < 45;
                                  return (
                                    <li key={spIdx} className="pl-1">
                                      {hasLabel ? (
                                        <>
                                          <strong className="text-zinc-950 font-semibold">
                                            {sp.slice(0, colonIdx + 1)}
                                          </strong>
                                          {sp.slice(colonIdx + 1)}
                                        </>
                                      ) : (
                                        sp
                                      )}
                                    </li>
                                  );
                                })}
                              </ol>
                            ) : (
                              <ul className="ml-5 sm:ml-6 space-y-1.5 list-disc text-sm text-zinc-800 font-sans leading-relaxed">
                                {pt.subPoints.map((sp, spIdx) => {
                                  const colonIdx = sp.indexOf(':');
                                  const hasLabel = colonIdx > 0 && colonIdx < 45;
                                  return (
                                    <li key={spIdx} className="pl-1">
                                      {hasLabel ? (
                                        <>
                                          <strong className="text-zinc-950 font-semibold">
                                            {sp.slice(0, colonIdx + 1)}
                                          </strong>
                                          {sp.slice(colonIdx + 1)}
                                        </>
                                      ) : (
                                        sp
                                      )}
                                    </li>
                                  );
                                })}
                              </ul>
                            )
                          )}

                          {pt.exampleOrDetail && (
                            <div className="ml-3 sm:ml-4 p-3 rounded-lg bg-zinc-50 border border-zinc-300 text-xs sm:text-sm text-zinc-700 font-sans leading-relaxed">
                              {pt.exampleOrDetail}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {sub.practicalTakeaway && (
                      <div className="ml-2 sm:ml-3 p-3.5 rounded-lg bg-amber-50 border-2 border-zinc-900 text-xs sm:text-sm text-amber-950 shadow-[2px_2px_0px_#18181B]">
                        <span className="font-['Silkscreen'] text-[10px] font-bold uppercase tracking-wider text-amber-900 block mb-1">
                          💡 KEY EXAM TAKEAWAY:
                        </span>
                        <span className="font-sans text-xs sm:text-sm leading-relaxed text-amber-950 font-medium">
                          {sub.practicalTakeaway}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Exam Focus Points Checklist */}
              <div className="p-4 rounded-xl bg-blue-50/80 border-2 border-zinc-900 space-y-2 shadow-[2px_2px_0px_#18181B]">
                <span className="font-['Silkscreen'] text-[10px] font-bold uppercase text-blue-900 block">
                  🎯 MUST-KNOW EXAM FOCUS POINTS:
                </span>
                <ul className="space-y-1.5 text-sm text-blue-950 font-sans leading-relaxed">
                  {activeModule.examFocusPoints.map((pt, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">•</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Official Documentation Links */}
              {activeModule.officialDocLinks && activeModule.officialDocLinks.length > 0 && (
                <div className="pt-4 border-t-2 border-zinc-200">
                  <span className="text-xs font-['Courier_Prime'] font-bold uppercase text-zinc-600 block mb-2">
                    Official Google Cloud Reference Links:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {activeModule.officialDocLinks.map((doc, idx) => (
                      <a
                        key={idx}
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="retro-btn px-3 py-1.5 text-xs text-blue-700 border-2 border-zinc-900 hover:bg-blue-50 font-['Courier_Prime']"
                      >
                        <span>{doc.title}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Official Google Training Resources & Further Review */}
              {(activeModule.slideDeckUrl || activeModule.audioDriveUrl) && (
                <div className="p-4 rounded-xl bg-amber-50/70 border-2 border-zinc-900 space-y-2.5 shadow-[2px_2px_0px_#18181B]">
                  <div className="flex items-center gap-2">
                    <span className="text-base">📚</span>
                    <span className="font-['Silkscreen'] text-[10px] font-bold uppercase text-amber-950">
                      OFFICIAL GOOGLE TRAINING RESOURCES & FURTHER REVIEW
                    </span>
                  </div>
                  <p className="text-xs text-zinc-700 font-sans leading-relaxed">
                    Review the authentic Google Instructor-Led Training (ILT) presentation slides and listen to the NotebookLM conversational podcast deep dive for full multi-sensory preparation:
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {activeModule.slideDeckUrl && (
                      <a
                        href={activeModule.slideDeckUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="retro-btn px-3 py-2 text-xs font-['Courier_Prime'] font-bold bg-white text-blue-800 border-2 border-zinc-900 hover:bg-blue-50 inline-flex items-center gap-2"
                      >
                        <FileText className="w-3.5 h-3.5 text-blue-600" />
                        <span>📑 View / Download Official Slide Deck (PDF)</span>
                        <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                      </a>
                    )}
                    {activeModule.audioDriveUrl && (
                      <a
                        href={activeModule.audioDriveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="retro-btn px-3 py-2 text-xs font-['Courier_Prime'] font-bold bg-white text-zinc-900 border-2 border-zinc-900 hover:bg-zinc-50 inline-flex items-center gap-2"
                      >
                        <Headphones className="w-3.5 h-3.5 text-zinc-700" />
                        <span>🎧 Open Full Podcast Audio in Google Drive</span>
                        <ExternalLink className="w-3.5 h-3.5 text-zinc-500" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Personal Student Notes Box */}
              <div className="pt-4 border-t-2 border-zinc-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-['Courier_Prime'] text-xs font-bold uppercase text-zinc-700 flex items-center gap-1.5">
                    <Edit3 className="w-3.5 h-3.5 text-zinc-600" />
                    My Personal Study Notes:
                  </span>
                  {!editingNote && (
                    <button
                      onClick={() => {
                        setNoteText(currentSavedNote);
                        setEditingNote(true);
                      }}
                      className="text-xs text-blue-700 hover:underline font-['Courier_Prime'] cursor-pointer font-bold"
                    >
                      {currentSavedNote ? 'Edit Notes' : '+ Add Note'}
                    </button>
                  )}
                </div>

                {editingNote ? (
                  <div className="space-y-2">
                    <textarea
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Jot down personal reminders or mnemonics..."
                      className="w-full p-3 rounded-lg border-2 border-zinc-900 bg-white font-sans text-sm sm:text-base text-zinc-900 focus:outline-none min-h-[90px] shadow-[2px_2px_0px_#18181B]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setEditingNote(false)}
                        className="retro-btn px-3 py-1 text-xs text-zinc-600"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSaveNote}
                        className="retro-btn-dark px-3 py-1 text-xs font-bold"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Save Notes
                      </button>
                    </div>
                  </div>
                ) : currentSavedNote ? (
                  <div className="p-3.5 rounded-lg bg-zinc-50 border-2 border-zinc-900 font-sans text-sm sm:text-base text-zinc-900 shadow-[2px_2px_0px_#18181B] leading-relaxed">
                    "{currentSavedNote}"
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-zinc-50/50 border border-dashed border-zinc-300 text-xs sm:text-sm font-sans italic text-zinc-500">
                    No personal notes added yet. Click "+ Add Note" to save notes for this module.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================
              VIEW 2: OFFICIAL BLUEPRINT Q&A (Topic-scoped & Deduplicated)
              ======================================================== */}
          {viewMode === 'officialQA' && (
            <div className="retro-card p-6 sm:p-8 space-y-6">
              <div className="border-b-2 border-zinc-900 pb-3">
                <span className="pixel-badge pixel-badge-blue mb-1">
                  OFFICIAL BLUEPRINT VERIFIED Q&A
                </span>
                <h2 className="text-xl sm:text-2xl font-bold font-sans text-zinc-900 mt-1">
                  {activeModule.courseTitle} — Official Review Q&A
                </h2>
                <p className="text-xs sm:text-sm text-zinc-600 mt-0.5">
                  Core questions and verified answers matching this module&apos;s topics in Google Cloud&apos;s official certification blueprint.
                </p>
              </div>

              <div className="space-y-6">
                {filteredOfficialTopics.map((top) => (
                  <div key={top.id} className="space-y-3">
                    <div className="flex items-center justify-between border-b-2 border-zinc-900 pb-1">
                      <h3 className="font-sans font-bold text-sm sm:text-base text-zinc-900 flex items-center gap-1.5">
                        <span>📂</span> {top.title}
                      </h3>
                      <span className="font-['Silkscreen'] text-[10px] bg-zinc-100 border border-zinc-900 px-2 py-0.5 rounded shadow-[1px_1px_0px_#18181B]">
                        {top.studyQA?.length} QUESTIONS
                      </span>
                    </div>

                    <div className="space-y-3.5">
                      {top.studyQA?.map((qa, i) => (
                        <div
                          key={i}
                          className="p-4 sm:p-5 rounded-lg bg-white border-2 border-zinc-900 shadow-[3px_3px_0px_#18181B] space-y-2.5"
                        >
                          <div className="flex items-start gap-2">
                            <span className="pixel-badge pixel-badge-blue shrink-0">
                              Q{i + 1}
                            </span>
                            <h4 className="font-sans font-bold text-sm sm:text-base text-zinc-900 leading-snug">
                              {qa.question}
                            </h4>
                          </div>

                          <div className="pl-3 border-l-3 border-emerald-600 bg-emerald-50/50 p-3 rounded border border-emerald-200">
                            <span className="font-['Silkscreen'] text-[9px] uppercase tracking-wider text-emerald-800 font-bold block mb-1">
                              ✓ OFFICIAL SOLUTION:
                            </span>
                            <p className="text-sm sm:text-base text-emerald-950 leading-relaxed font-sans font-medium">
                              {qa.answer}
                            </p>
                          </div>

                          {qa.officialSource && (
                            <div className="pt-1 text-right">
                              <a
                                href={qa.officialSource}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-blue-700 hover:underline font-['Courier_Prime'] inline-flex items-center gap-1 font-bold"
                              >
                                <span>Official Google Cloud Reference</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Module Navigation (Previous / Next) */}
          <div className="retro-card p-4 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3 overflow-hidden">
            <button
              onClick={() => prevModule && handleSelectModule(prevModule.id)}
              disabled={!prevModule}
              title={
                prevModule
                  ? `Previous: ${prevModule.courseTitle.replace(/^(Course|Module) \d:\s*/, '')}`
                  : undefined
              }
              className={`retro-btn w-full min-w-0 px-3.5 py-2.5 text-xs sm:text-sm font-['Courier_Prime'] font-bold border-2 flex items-center justify-center gap-2 transition-all ${
                prevModule
                  ? 'bg-white text-zinc-900 border-zinc-900 hover:bg-zinc-100 cursor-pointer'
                  : 'bg-zinc-100 text-zinc-400 border-zinc-300 cursor-not-allowed opacity-60 shadow-none'
              }`}
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span className="truncate min-w-0">
                {prevModule
                  ? `Previous: ${prevModule.courseTitle.replace(/^(Course|Module) \d:\s*/, '')}`
                  : 'First Module'}
              </span>
            </button>

            <span className="font-['Silkscreen'] text-[10px] text-zinc-500 text-center whitespace-nowrap px-1">
              STAGE 0{activeIndex + 1} / 0{COMPREHENSIVE_STUDY_MODULES.length}
            </span>

            <button
              onClick={() => nextModule && handleSelectModule(nextModule.id)}
              disabled={!nextModule}
              title={
                nextModule
                  ? `Next: ${nextModule.courseTitle.replace(/^(Course|Module) \d:\s*/, '')}`
                  : undefined
              }
              className={`retro-btn w-full min-w-0 px-3.5 py-2.5 text-xs sm:text-sm font-['Courier_Prime'] font-bold border-2 flex items-center justify-center gap-2 transition-all ${
                nextModule
                  ? 'bg-zinc-900 text-white border-zinc-900 hover:bg-zinc-800 cursor-pointer'
                  : 'bg-zinc-100 text-zinc-400 border-zinc-300 cursor-not-allowed opacity-60 shadow-none'
              }`}
            >
              <span className="truncate min-w-0">
                {nextModule
                  ? `Next: ${nextModule.courseTitle.replace(/^(Course|Module) \d:\s*/, '')}`
                  : 'Final Module'}
              </span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
