import { useState } from "react";
import { FileText, Link as LinkIcon, Briefcase, Download, Loader2, CheckCircle2, Mic, LayoutTemplate, FileStack } from "lucide-react";
import VoiceInput from "./VoiceInput";
import Markdown from "react-markdown";
import { GoogleGenAI } from "@google/genai";

export default function MainApp({ user, onLogout }: { user: any; onLogout: () => void }) {
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [linkedin, setLinkedin] = useState("");
  const [brief, setBrief] = useState("");
  const [jd, setJd] = useState("");
  const [template, setTemplate] = useState("modern");
  const [pageCount, setPageCount] = useState("auto");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedResume, setGeneratedResume] = useState("");
  const [activeTab, setActiveTab] = useState<"input" | "result">("input");

  const handleGenerate = async () => {
    if (!resumeFile || !jd) {
      alert("Please provide at least your current resume file and a job description.");
      return;
    }

    setIsGenerating(true);
    try {
      const formData = new FormData();
      formData.append("resumeFile", resumeFile);

      const parseResponse = await fetch("/api/parse", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      let parseData;
      const contentType = parseResponse.headers.get("content-type");
      if (contentType && contentType.indexOf("application/json") !== -1) {
        parseData = await parseResponse.json();
      } else {
        const text = await parseResponse.text();
        console.error("Non-JSON response:", text);
        throw new Error("Server returned an invalid response. Please check the server logs.");
      }

      if (!parseResponse.ok) {
        throw new Error(parseData.error || "Failed to parse resume");
      }

      const resumeText = parseData.resumeText;

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const prompt = `
You are an expert resume writer and ATS (Applicant Tracking System) optimization specialist.
Your task is to tailor the provided resume to the provided job description to achieve a 100% ATS match.

INPUTS:
---
Base Resume:
${resumeText}
---
LinkedIn Profile Link:
${linkedin || "Not provided"}
---
Additional Brief/Context:
${brief || "Not provided"}
---
Job Description:
${jd}
---

INSTRUCTIONS:
1. Analyze the Job Description for key skills, keywords, and requirements.
2. Rewrite the Base Resume to highlight the experiences and skills that align perfectly with the Job Description.
3. Incorporate any relevant information from the "Additional Brief/Context".
4. Ensure the formatting is clean, professional, and ATS-friendly.
5. Use strong action verbs and quantify achievements where possible.
6. Format the resume using standard Markdown:
   - Use # for your Name and Contact Info
   - Use ## for main sections (Summary, Experience, Education, Skills)
   - Use ### for Job Titles/Company Names
   - Use bullet points for responsibilities and achievements
7. Target Length: ${pageCount === '1' ? 'Strictly 1 page. Be extremely concise and only include the most relevant information.' : pageCount === '2' ? 'Up to 2 pages.' : 'As long as needed.'}
8. Return the final tailored resume formatted in Markdown. Do not include any conversational filler, just the Markdown resume.
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: prompt,
      });

      if (!response.text) {
        throw new Error("Failed to generate resume content");
      }

      setGeneratedResume(response.text);
      setActiveTab("result");
    } catch (error: any) {
      console.error("Error generating resume:", error);
      alert(error.message || "Failed to generate resume. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    let templateStyles = "";
    if (template === "modern") {
      templateStyles = `
        body { font-family: system-ui, -apple-system, sans-serif; color: #27272a; }
        h1, h2, h3 { font-family: system-ui, -apple-system, sans-serif; font-weight: 600; color: #18181b; }
        a { color: #4f46e5; text-decoration: none; }
      `;
    } else if (template === "classic") {
      templateStyles = `
        body { font-family: Georgia, Cambria, "Times New Roman", Times, serif; color: #292524; }
        h1, h2, h3 { font-family: Georgia, Cambria, "Times New Roman", Times, serif; font-weight: 700; color: #1c1917; }
      `;
    } else if (template === "minimalist") {
      templateStyles = `
        body { font-family: system-ui, -apple-system, sans-serif; color: #6b7280; font-weight: 300; }
        h1, h2, h3 { font-family: system-ui, -apple-system, sans-serif; font-weight: 300; letter-spacing: 0.05em; color: #111827; }
      `;
    } else if (template === "executive") {
      templateStyles = `
        body { font-family: system-ui, -apple-system, sans-serif; color: #334155; }
        h1, h2, h3 { font-family: system-ui, -apple-system, sans-serif; font-weight: 600; color: #0f172a; }
        h2 { border-bottom: 2px solid #1e293b; padding-bottom: 0.25rem; }
      `;
    }

    const printWindow = window.open("", "_blank");
    if (printWindow) {
      const fontSize = pageCount === "1" ? "12px" : "14px";
      const spacing = pageCount === "1" ? "0.5rem" : "1rem";
      
      printWindow.document.write(`
        <html>
          <head>
            <title>Tailored Resume</title>
            <style>
              body { line-height: 1.5; padding: 2rem; max-width: 800px; margin: 0 auto; font-size: ${fontSize}; }
              h1 { font-size: 2.25em; margin-bottom: 0.5rem; }
              h2 { font-size: 1.5em; margin-top: 1.5em; margin-bottom: 0.75rem; }
              h3 { font-size: 1.125em; margin-top: 1em; margin-bottom: 0.25rem; }
              p { margin-top: 0; margin-bottom: ${spacing}; }
              ul { margin-top: 0; margin-bottom: ${spacing}; padding-left: 1.5rem; }
              li { margin-bottom: 0.25rem; }
              ${templateStyles}
              @media print {
                body { padding: 0; }
                @page { margin: 1cm; }
              }
            </style>
          </head>
          <body>
            <div class="markdown-body">
              ${document.getElementById("resume-content")?.innerHTML || ""}
            </div>
            <script>
              window.onload = () => {
                window.print();
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="bg-white shadow-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-indigo-600 p-2">
              <Briefcase className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-zinc-900">ATS Resume Tailor</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {user.picture && (
                <img src={user.picture} alt={user.name} className="h-8 w-8 rounded-full" referrerPolicy="no-referrer" />
              )}
              <span className="text-sm font-medium text-zinc-700">{user.name}</span>
            </div>
            <button
              onClick={onLogout}
              className="text-sm text-zinc-500 hover:text-zinc-900"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex space-x-1 rounded-xl bg-zinc-200/50 p-1">
          <button
            onClick={() => setActiveTab("input")}
            className={`flex-1 rounded-lg py-2.5 text-sm font-medium transition-all ${
              activeTab === "input"
                ? "bg-white text-zinc-900 shadow-sm"
                : "text-zinc-600 hover:bg-white/50 hover:text-zinc-900"
            }`}
          >
            1. Input Details
          </button>
          <button
            onClick={() => setActiveTab("result")}
            disabled={!generatedResume}
            className={`flex-1 rounded-lg py-2.5 text-sm font-medium transition-all ${
              activeTab === "result"
                ? "bg-white text-zinc-900 shadow-sm"
                : "text-zinc-600 hover:bg-white/50 hover:text-zinc-900 disabled:opacity-50 disabled:hover:bg-transparent"
            }`}
          >
            2. Tailored Resume
          </button>
        </div>

        {activeTab === "input" ? (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-6">
              <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-100">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-900">
                  <FileText className="h-5 w-5 text-indigo-500" />
                  Your Current Resume (PDF or DOCX)
                </h2>
                <div className="flex items-center justify-center w-full">
                  <label htmlFor="resume-upload" className="flex flex-col items-center justify-center w-full h-32 border-2 border-zinc-300 border-dashed rounded-xl cursor-pointer bg-zinc-50 hover:bg-zinc-100 transition-colors">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <FileText className="w-8 h-8 mb-3 text-zinc-400" />
                      <p className="mb-2 text-sm text-zinc-500">
                        <span className="font-semibold">Click to upload</span> or drag and drop
                      </p>
                      <p className="text-xs text-zinc-500">PDF or DOCX (MAX. 10MB)</p>
                    </div>
                    <input
                      id="resume-upload"
                      type="file"
                      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          setResumeFile(e.target.files[0]);
                        }
                      }}
                    />
                  </label>
                </div>
                {resumeFile && (
                  <div className="mt-3 flex items-center gap-2 text-sm text-indigo-600 bg-indigo-50 p-2 rounded-lg">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="truncate">{resumeFile.name}</span>
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-100">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-900">
                  <LinkIcon className="h-5 w-5 text-indigo-500" />
                  LinkedIn Profile
                </h2>
                <input
                  type="url"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  placeholder="https://linkedin.com/in/yourprofile"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-100">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-900">
                  <Mic className="h-5 w-5 text-indigo-500" />
                  Brief About Yourself
                </h2>
                <p className="mb-3 text-xs text-zinc-500">
                  Use voice typing to quickly add any recent achievements or context not in your resume.
                </p>
                <VoiceInput
                  value={brief}
                  onChange={setBrief}
                  placeholder="I recently led a team of 5 engineers to deliver..."
                />
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-100">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-900">
                  <LayoutTemplate className="h-5 w-5 text-indigo-500" />
                  Resume Template
                </h2>
                <div className="grid grid-cols-2 gap-3 mb-6">
                  {["modern", "classic", "minimalist", "executive"].map((t) => (
                    <button
                      key={t}
                      onClick={() => setTemplate(t)}
                      className={`rounded-xl border p-3 text-sm font-medium capitalize transition-all ${
                        template === t
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-900">
                  <FileStack className="h-5 w-5 text-indigo-500" />
                  Target Length
                </h2>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: "1", label: "1 Page" },
                    { id: "2", label: "2 Pages" },
                    { id: "auto", label: "Auto" }
                  ].map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setPageCount(p.id)}
                      className={`rounded-xl border p-3 text-sm font-medium transition-all ${
                        pageCount === p.id
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-100 h-full flex flex-col">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-900">
                  <Briefcase className="h-5 w-5 text-indigo-500" />
                  Job Description (JD)
                </h2>
                <p className="mb-3 text-xs text-zinc-500">
                  Paste the full job description here. We'll tailor your resume to match these exact requirements.
                </p>
                <textarea
                  value={jd}
                  onChange={(e) => setJd(e.target.value)}
                  placeholder="Paste the job description here..."
                  className="w-full flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 min-h-[300px]"
                />
                
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || !resumeFile || !jd}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3.5 text-sm font-semibold text-white transition-all hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Tailoring Resume...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-5 w-5" />
                      Generate Tailored Resume
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-zinc-100">
            <div className="mb-6 flex items-center justify-between border-b border-zinc-100 pb-6">
              <div>
                <h2 className="text-2xl font-bold text-zinc-900">Your Tailored Resume</h2>
                <p className="text-sm text-zinc-500 mt-1">Optimized for ATS based on the provided Job Description.</p>
              </div>
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
              >
                <Download className="h-4 w-4" />
                Download / Print
              </button>
            </div>
            
            <div id="resume-content" className={`prose max-w-none ${
              template === "modern" ? "prose-zinc prose-headings:font-sans prose-headings:font-semibold prose-a:text-indigo-600" :
              template === "classic" ? "prose-stone prose-headings:font-serif prose-headings:font-bold prose-p:font-serif prose-li:font-serif" :
              template === "minimalist" ? "prose-gray prose-headings:font-light prose-headings:tracking-wider prose-p:text-gray-500" :
              "prose-slate prose-headings:text-slate-900 prose-headings:border-b-2 prose-headings:border-slate-800 prose-headings:pb-1"
            }`}>
              <Markdown>{generatedResume}</Markdown>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
