import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileUp,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { studentApi } from '../api/student';
import { aiApi } from '../api/ai';
import { AI_DEGRADED_CODES } from '../utils/constants';
import { formatDate, formatValue, getAnalysisPayload, validatePdfFile } from '../utils/formatters';
import PageHeader from '../components/PageHeader';
import ErrorBanner from '../components/ErrorBanner';
import LoadingSkeleton from '../components/LoadingSkeleton';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import ConfirmationDialog from '../components/ConfirmationDialog';
import { useToast } from '../components/Toast';

function getResumeDisplayName(resume, fallback = 'Resume.pdf') {
  return resume?.originalName || resume?.fileName || resume?.filename || fallback;
}

export default function StudentResumePage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [resumes, setResumes] = useState([]);
  const [resumesPagination, setResumesPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [analyses, setAnalyses] = useState([]);
  const [analysesPagination, setAnalysesPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);

  const [setAsPrimary, setSetAsPrimary] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [error, setError] = useState(null);
  const [aiWarning, setAiWarning] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const loadData = useCallback(async (resumePage = 1, analysisPage = 1) => {
    setLoading(true);
    setError(null);
    try {
      const [resList, analysisList] = await Promise.all([
        studentApi.listResumes({ page: resumePage, limit: 20 }),
        aiApi.listResumeAnalyses({ page: analysisPage, limit: 10 }).catch(() => ({
          data: [],
          pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
        })),
      ]);

      setResumes(resList.data || []);
      setResumesPagination(
        resList.pagination || { page: resumePage, limit: 20, total: (resList.data || []).length, totalPages: 1 }
      );

      const history = analysisList.data || [];
      setAnalyses(history);
      setAnalysesPagination(
        analysisList.pagination || { page: analysisPage, limit: 10, total: history.length, totalPages: 1 }
      );

      setSelectedAnalysis((prev) => prev || (history.length > 0 ? history[0] : null));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(1, 1);
  }, [loadData]);

  async function processFileUpload(file) {
    setError(null);
    setAiWarning(null);

    const check = validatePdfFile(file);
    if (!check.valid) {
      setError({ message: check.error });
      return;
    }

    setUploading(true);
    try {
      const result = await studentApi.uploadResume(file, { setAsPrimary });
      const statusText = result.parseStatus || 'extracted';
      toast.success(
        'Resume uploaded',
        `${file.name} (${statusText}). Ready for AI analysis.`
      );
      await loadData(1, analysesPagination.page);
    } catch (err) {
      setError(err);
    } finally {
      setUploading(false);
    }
  }

  function handleFileInputChange(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      processFileUpload(file);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragActive(false);
    if (uploading) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processFileUpload(file);
    }
  }

  async function handleAnalyze(resumeId) {
    setError(null);
    setAiWarning(null);
    setAnalyzingId(resumeId);
    try {
      const result = await aiApi.analyzeResume(resumeId);
      setSelectedAnalysis(result);
      toast.success('AI extraction completed', 'Skills and experience grounded from your PDF.');
      await loadData(resumesPagination.page, 1);
    } catch (err) {
      if (
        AI_DEGRADED_CODES.has(err.code) ||
        err.status === 503 ||
        err.status === 429 ||
        err.status === 502
      ) {
        setAiWarning(
          'AI resume analysis is temporarily unavailable. Your uploaded PDF is saved and ready for job applications.'
        );
      } else {
        setError(err);
      }
    } finally {
      setAnalyzingId(null);
    }
  }

  async function handleViewAnalysis(analysis) {
    const aid = analysis._id || analysis.id;
    if (!aid) {
      setSelectedAnalysis(analysis);
      return;
    }
    setLoadingAnalysis(true);
    try {
      const full = await aiApi.getResumeAnalysis(aid);
      setSelectedAnalysis(full || analysis);
    } catch {
      setSelectedAnalysis(analysis);
    } finally {
      setLoadingAnalysis(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget._id || deleteTarget.id;
    setDeleting(true);
    setDeleteError(null);
    try {
      await studentApi.deleteResume(id);
      toast.info(
        'Resume deleted',
        `${getResumeDisplayName(deleteTarget)} removed.`
      );
      setDeleteTarget(null);
      await loadData(resumesPagination.page, analysesPagination.page);
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete resume.');
    } finally {
      setDeleting(false);
    }
  }

  if (loading) return <LoadingSkeleton variant="page" />;

  const extracted = getAnalysisPayload(selectedAnalysis);
  const technicalSkills = extracted?.skills?.technical || [];
  const toolSkills = extracted?.skills?.tools || [];
  const softSkills = extracted?.skills?.soft || [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Resume & Grounded AI"
        subtitle="PDF-only up to 5 MB. AI extraction strictly reflects information present in your resume."
        badge={
          <span className="inline-flex items-center rounded-full border border-[#292938] bg-[#181821] px-3 py-0.5 text-xs font-medium text-[#C5C7D0]">
            Zero-fabrication PDF extraction
          </span>
        }
      />

      {error && <ErrorBanner message={error.message} details={error.details} />}
      {aiWarning && (
        <ErrorBanner
          variant="warning"
          title="AI Analysis Unavailable"
          message={aiWarning}
        />
      )}

      {/* Top 12-col Asymmetric Split (5 / 7) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Upload Dropzone & My Resumes (5 cols) */}
        <div className="space-y-6 lg:col-span-5">
          {/* Upload Box */}
          <section className="rounded-xl border border-[#292938] bg-[#181821] p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#F4F4F8]">
              Upload PDF Resume
            </h2>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
                dragActive
                  ? 'border-[#8275FF] bg-[#8275FF]/10'
                  : 'border-[#292938] bg-[#0B0B10]'
              }`}
            >
              <FileUp className="mx-auto h-8 w-8 text-[#8275FF]" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-[#F4F4F8]">
                Drop PDF here or browse
              </p>
              <p className="mt-1 font-mono text-xs text-[#9FA3B8]">
                Max 5 MB · application/pdf
              </p>

              <label className="mt-4 inline-flex h-10 cursor-pointer items-center rounded-md bg-[#8275FF] px-4 text-sm font-semibold text-[#0B0B10] transition-colors hover:bg-[#9388FF] focus-within:ring-2 focus-within:ring-[#8275FF] focus-within:ring-offset-2 focus-within:ring-offset-[#0B0B10]">
                <span>{uploading ? 'Uploading…' : 'Select PDF File'}</span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  disabled={uploading}
                  onChange={handleFileInputChange}
                  className="sr-only"
                />
              </label>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#C5C7D0]">
              <input
                type="checkbox"
                checked={setAsPrimary}
                onChange={(e) => setSetAsPrimary(e.target.checked)}
                className="h-4 w-4 rounded border-[#3A3A4E] bg-[#0B0B10] text-[#8275FF] focus-visible:ring-2 focus-visible:ring-[#8275FF]"
              />
              <span>Set as primary resume on upload</span>
            </label>
          </section>

          {/* My Resumes List */}
          <section className="rounded-xl border border-[#292938] bg-[#181821] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#292938] pb-3">
              <h2 className="text-base font-semibold text-[#F4F4F8]">
                My Resumes ({resumesPagination.total})
              </h2>
            </div>

            {resumes.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title="No resumes uploaded yet"
                description="Upload a PDF (max 5 MB) to unlock AI skill extraction and job matching."
              />
            ) : (
              <ul className="divide-y divide-[#292938]">
                {resumes.map((r) => {
                  const id = r._id || r.id;
                  const displayName = getResumeDisplayName(r);
                  const parseStatus = r.parseStatus || 'extracted';

                  return (
                    <li
                      key={id}
                      className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-medium text-[#F4F4F8]">
                            {displayName}
                          </p>
                          {r.isPrimary && (
                            <span className="rounded-full border border-[#8275FF]/40 bg-[#8275FF]/15 px-2 py-0.5 text-[11px] font-medium text-[#C5C7D0]">
                              Primary
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#9FA3B8]">
                          <span>Uploaded {formatDate(r.createdAt)}</span>
                          <StatusBadge status={parseStatus} />
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={analyzingId === id}
                          onClick={() => handleAnalyze(id)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#8275FF]/40 bg-[#8275FF]/15 px-3 text-xs font-medium text-[#F4F4F8] transition-colors hover:bg-[#8275FF]/25 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-[#8275FF]" aria-hidden="true" />
                          {analyzingId === id ? 'Analyzing…' : 'Analyze'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget(r);
                          }}
                          aria-label={`Delete ${displayName}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#292938] bg-[#0B0B10] text-[#9FA3B8] transition-colors hover:border-rose-800/70 hover:bg-rose-950/60 hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right: Active Grounded AI Analysis Viewer (7 cols) */}
        <section className="rounded-xl border border-[#292938] bg-[#181821] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#292938] pb-4">
            <div>
              <h2 className="text-base font-semibold text-[#F4F4F8]">
                Grounded AI Analysis Result
              </h2>
              <p className="mt-0.5 text-xs text-[#9FA3B8]">
                Strictly extracted from uploaded PDF text — missing fields are never fabricated.
              </p>
            </div>
            {extracted && (
              <StatusBadge status={extracted?.analysisStatus || selectedAnalysis?.status || 'completed'} />
            )}
          </div>

          {analyzingId || loadingAnalysis ? (
            <div className="mt-5 space-y-4" aria-live="polite">
              <p className="text-xs font-medium text-[#8275FF]">
                Extracting skills and experience from your PDF…
              </p>
              <LoadingSkeleton variant="line" rows={8} />
            </div>
          ) : !extracted ? (
            <div className="mt-6">
              <EmptyState
                icon={<Sparkles className="h-5 w-5" />}
                title="No AI analysis selected"
                description="Click 'Analyze' on any uploaded resume to extract verified skills, education, and experience."
              />
            </div>
          ) : (
            <div className="mt-5 space-y-6 text-sm">
              {/* Summary */}
              <div>
                <h3 className="text-xs font-semibold text-[#9FA3B8]">
                  Summary
                </h3>
                <p className="mt-1.5 leading-relaxed text-[#C5C7D0]">
                  {formatValue(extracted.summary)}
                </p>
              </div>

              {/* Extracted Skills (Technical / Tools / Soft) */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-[#9FA3B8]">
                  Extracted Skills
                </h3>

                <div className="space-y-2.5 rounded-lg border border-[#292938] bg-[#0B0B10] p-4">
                  <div>
                    <span className="text-xs font-medium text-[#9FA3B8]">Technical:</span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {technicalSkills.length > 0 ? (
                        technicalSkills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md border border-[#8275FF]/40 bg-[#8275FF]/15 px-2.5 py-0.5 text-xs font-medium text-[#F4F4F8]"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#9FA3B8]">Not specified</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="text-xs font-medium text-[#9FA3B8]">Tools:</span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {toolSkills.length > 0 ? (
                        toolSkills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md border border-[#3A3A4E] bg-[#292938] px-2.5 py-0.5 text-xs text-[#C5C7D0]"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#9FA3B8]">Not specified</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="text-xs font-medium text-[#9FA3B8]">Soft:</span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {softSkills.length > 0 ? (
                        softSkills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md border border-emerald-800/70 bg-emerald-950/60 px-2.5 py-0.5 text-xs text-emerald-400"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#9FA3B8]">Not specified</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Education & Experience */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold text-[#9FA3B8]">
                    Education ({extracted.education?.length || 0})
                  </h3>
                  {extracted.education?.length ? (
                    <ul className="mt-2 space-y-2">
                      {extracted.education.map((edu, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg border border-[#292938] bg-[#0B0B10] p-3 text-xs"
                        >
                          <p className="font-semibold text-[#F4F4F8]">
                            {formatValue(edu.degree)} — {formatValue(edu.fieldOfStudy)}
                          </p>
                          <p className="mt-0.5 text-[#C5C7D0]">
                            {formatValue(edu.institution)}
                          </p>
                          <p className="mt-1 font-mono text-[#9FA3B8]">
                            CGPA: {formatValue(edu.cgpa)}
                            {edu.startYear || edu.endYear
                              ? ` · ${formatValue(edu.startYear, '?')}–${formatValue(edu.endYear, '?')}`
                              : ''}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-[#9FA3B8]">None extracted from resume</p>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#9FA3B8]">
                    Experience ({extracted.experience?.length || 0})
                  </h3>
                  {extracted.experience?.length ? (
                    <ul className="mt-2 space-y-2">
                      {extracted.experience.map((exp, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg border border-[#292938] bg-[#0B0B10] p-3 text-xs"
                        >
                          <p className="font-semibold text-[#F4F4F8]">
                            {formatValue(exp.title)}
                          </p>
                          <p className="mt-0.5 text-[#C5C7D0]">
                            {formatValue(exp.organization)}
                          </p>
                          <p className="mt-1 font-mono text-[#9FA3B8]">
                            {formatValue(exp.duration)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-[#9FA3B8]">None extracted from resume</p>
                  )}
                </div>
              </div>

              {/* Projects & Certifications */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold text-[#9FA3B8]">
                    Projects ({extracted.projects?.length || 0})
                  </h3>
                  {extracted.projects?.length ? (
                    <ul className="mt-2 space-y-2">
                      {extracted.projects.map((proj, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg border border-[#292938] bg-[#0B0B10] p-3 text-xs"
                        >
                          <p className="font-semibold text-[#F4F4F8]">
                            {formatValue(proj.name)}
                          </p>
                          {proj.description && (
                            <p className="mt-1 text-[#C5C7D0]">{proj.description}</p>
                          )}
                          {proj.technologies?.length > 0 && (
                            <p className="mt-1 font-mono text-[#9FA3B8]">
                              {proj.technologies.join(' · ')}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-[#9FA3B8]">None extracted from resume</p>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#9FA3B8]">
                    Certifications ({extracted.certifications?.length || 0})
                  </h3>
                  {extracted.certifications?.length ? (
                    <ul className="mt-2 space-y-2">
                      {extracted.certifications.map((cert, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg border border-[#292938] bg-[#0B0B10] p-3 text-xs text-[#C5C7D0]"
                        >
                          {typeof cert === 'string'
                            ? cert
                            : formatValue(cert?.name || cert?.title)}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-[#9FA3B8]">None extracted from resume</p>
                  )}
                </div>
              </div>

              {/* Missing Sections Callout */}
              {extracted.missingSections?.length > 0 && (
                <div className="flex items-start gap-2.5 rounded-lg border border-[#FF792F]/40 bg-[#FF792F]/10 p-3.5 text-xs text-[#FF792F]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <span className="font-semibold">Missing sections detected: </span>
                    <span className="text-[#C5C7D0]">
                      {extracted.missingSections.join(', ')}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Bottom: Analysis History */}
      <section className="rounded-xl border border-[#292938] bg-[#181821] p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#292938] pb-3">
          <h2 className="text-base font-semibold text-[#F4F4F8]">
            Analysis History ({analysesPagination.total})
          </h2>
        </div>

        {analyses.length === 0 ? (
          <p className="text-xs text-[#9FA3B8]">
            No AI resume analyses recorded yet.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#292938] text-left text-xs">
                <thead>
                  <tr className="text-[#9FA3B8]">
                    <th scope="col" className="py-2.5 pr-4 font-medium">Date</th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">Status</th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">Technical Skills</th>
                    <th scope="col" className="py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#292938]">
                  {analyses.map((a) => {
                    const aid = a._id || a.id;
                    const active = (selectedAnalysis?._id || selectedAnalysis?.id) === aid;
                    const techCount =
                      getAnalysisPayload(a)?.skills?.technical?.length ??
                      getAnalysisPayload(a)?.skills?.length ??
                      0;

                    return (
                      <tr
                        key={aid}
                        className={active ? 'bg-[#8275FF]/10' : 'hover:bg-[#1E1E2A]'}
                      >
                        <td className="py-3 pr-4 font-mono text-[#C5C7D0]">
                          {formatDate(a.createdAt)}
                        </td>
                        <td className="py-3 pr-4">
                          <StatusBadge status={getAnalysisPayload(a)?.analysisStatus || a.status || 'completed'} />
                        </td>
                        <td className="py-3 pr-4 font-mono text-[#C5C7D0]">
                          {techCount} extracted
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleViewAnalysis(a)}
                            className="inline-flex h-8 items-center rounded-md border border-[#292938] bg-[#0B0B10] px-3 text-xs font-medium text-[#C5C7D0] hover:border-[#8275FF] hover:text-[#F4F4F8]"
                          >
                            View Result
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {analysesPagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#292938] pt-3 text-xs text-[#9FA3B8]">
                <span className="font-mono">
                  Page {analysesPagination.page} of {analysesPagination.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={analysesPagination.page <= 1}
                    onClick={() => loadData(resumesPagination.page, analysesPagination.page - 1)}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-[#292938] bg-[#0B0B10] px-2.5 text-xs text-[#C5C7D0] disabled:opacity-50"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={analysesPagination.page >= analysesPagination.totalPages}
                    onClick={() => loadData(resumesPagination.page, analysesPagination.page + 1)}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-[#292938] bg-[#0B0B10] px-2.5 text-xs text-[#C5C7D0] disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Delete Resume Confirmation Dialog (role="alertdialog") */}
      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Resume?"
        description={`Are you sure you want to delete ${getResumeDisplayName(
          deleteTarget,
          'this resume'
        )}? Past applications that referenced this resume will retain their snapshot, but you cannot undo this deletion.`}
        confirmLabel="Delete Resume"
        cancelLabel="Cancel"
        variant="danger"
        isLoading={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
      />
    </div>
  );
}
