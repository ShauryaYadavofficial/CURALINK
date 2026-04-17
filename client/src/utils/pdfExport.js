// client/src/utils/pdfExport.js
// Utility to generate and download PDF from chat analysis

/**
 * Generate a PDF document from chat data and trigger download
 */
export function exportChatToPDF(patientContext, messages, currentDisease) {
  // Filter messages to only include those relevant to the current disease
  const relevantMessages = filterMessagesForDisease(messages, currentDisease);

  if (relevantMessages.length === 0) {
    alert("No messages to export for this disease.");
    return;
  }

  // Create HTML content for the PDF
  const htmlContent = generateHTMLReport(patientContext, relevantMessages, currentDisease);

  // Use modern approach: create a blob and download
  const element = document.createElement("div");
  element.innerHTML = htmlContent;
  element.style.display = "none";
  document.body.appendChild(element);

  // Use html2pdf if available, otherwise use a simple text-based approach
  if (window.html2pdf) {
    // If html2pdf library is loaded
    const options = {
      margin: [10, 10, 10, 10],
      filename: `CuraLink_${patientContext.name || "Report"}_${formatDate(new Date())}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { orientation: "portrait", unit: "mm", format: "a4" },
    };
    window.html2pdf().set(options).from(element).save();
  } else {
    // Fallback: use print-to-PDF
    console.warn("html2pdf not available, using print dialog");
    window.print();
  }

  document.body.removeChild(element);
}

/**
 * Filter messages to include only those related to the current disease
 */
function filterMessagesForDisease(messages, currentDisease) {
  if (!currentDisease) return messages;

  const diseaseKeywords = extractKeywordsFromDisease(currentDisease);

  return messages.filter((msg) => {
    const content = typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content);
    const contentLower = content.toLowerCase();

    // Include user messages that ask about the disease
    if (msg.role === "user") {
      return diseaseKeywords.some((keyword) =>
        contentLower.includes(keyword.toLowerCase())
      );
    }

    // Include AI responses to questions about the disease
    if (msg.role === "assistant") {
      return diseaseKeywords.some((keyword) =>
        contentLower.includes(keyword.toLowerCase())
      );
    }

    return false;
  });
}

/**
 * Extract keywords from disease name for filtering
 * e.g., "Parkinson's disease" → ["parkinson", "disease"]
 */
function extractKeywordsFromDisease(disease) {
  if (!disease) return [];
  return disease
    .toLowerCase()
    .split(/[\s-]+/)
    .filter((word) => word.length > 2); // Filter out short words
}

/**
 * Format date as YYYY-MM-DD
 */
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Generate HTML report from chat data
 */
function generateHTMLReport(patientContext, messages, currentDisease) {
  const timestamp = new Date().toLocaleString();
  const reportHTML = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>CuraLink Medical Research Report</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          background: #fff;
          padding: 40px;
        }
        .header {
          text-align: center;
          margin-bottom: 40px;
          border-bottom: 3px solid #2563eb;
          padding-bottom: 20px;
        }
        .header h1 {
          font-size: 28px;
          color: #1e40af;
          margin-bottom: 10px;
        }
        .header p {
          color: #666;
          font-size: 14px;
        }
        .patient-info {
          background: #f3f4f6;
          padding: 20px;
          border-radius: 8px;
          margin-bottom: 30px;
          border-left: 4px solid #2563eb;
        }
        .patient-info h2 {
          font-size: 16px;
          color: #1e40af;
          margin-bottom: 12px;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
          font-size: 14px;
        }
        .info-label {
          font-weight: 600;
          color: #374151;
        }
        .info-value {
          color: #666;
        }
        .messages-container {
          margin-top: 30px;
        }
        .message {
          margin-bottom: 25px;
          page-break-inside: avoid;
        }
        .message.user {
          text-align: right;
          margin-right: 0;
        }
        .message-content {
          display: inline-block;
          padding: 12px 16px;
          border-radius: 8px;
          max-width: 90%;
        }
        .message.user .message-content {
          background: #2563eb;
          color: white;
          text-align: left;
        }
        .message.assistant .message-content {
          background: #f3f4f6;
          color: #333;
          text-align: left;
        }
        .message-role {
          font-size: 12px;
          color: #666;
          margin-bottom: 4px;
          font-weight: 600;
        }
        .message.user .message-role {
          color: #2563eb;
          text-align: right;
        }
        .insight {
          margin: 12px 0;
          padding-left: 16px;
          border-left: 2px solid #2563eb;
          font-size: 14px;
        }
        .insight-text {
          color: #333;
          margin-bottom: 4px;
        }
        .source-ref {
          color: #2563eb;
          font-size: 12px;
          font-weight: 600;
        }
        .confidence {
          display: inline-block;
          padding: 2px 8px;
          margin-left: 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
        }
        .confidence.high {
          background: #dcfce7;
          color: #166534;
        }
        .confidence.medium {
          background: #fef3c7;
          color: #92400e;
        }
        .confidence.low {
          background: #fee2e2;
          color: #991b1b;
        }
        .trial {
          background: #f0f9ff;
          padding: 12px;
          border-radius: 6px;
          margin: 8px 0;
          font-size: 13px;
          border-left: 3px solid #0284c7;
        }
        .trial-title {
          font-weight: 600;
          color: #0c4a6e;
          margin-bottom: 4px;
        }
        .section-title {
          font-size: 16px;
          font-weight: 700;
          color: #1e40af;
          margin: 20px 0 12px 0;
          padding-bottom: 8px;
          border-bottom: 2px solid #dbeafe;
        }
        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
          text-align: center;
          font-size: 12px;
          color: #999;
        }
        .disclaimer {
          background: #fef2f2;
          padding: 12px;
          border-radius: 6px;
          margin-top: 20px;
          font-size: 12px;
          border-left: 3px solid #dc2626;
          color: #7f1d1d;
        }
        @media print {
          body {
            padding: 0;
          }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>🧬 CuraLink Medical Research Report</h1>
        <p>AI-Powered Medical Research Analysis</p>
      </div>

      <div class="patient-info">
        <h2>Patient Information</h2>
        <div class="info-row">
          <span class="info-label">Patient Name:</span>
          <span class="info-value">${patientContext.name || "Not provided"}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Disease/Condition:</span>
          <span class="info-value">${currentDisease || "Not specified"}</span>
        </div>
        ${
          patientContext.location
            ? `
          <div class="info-row">
            <span class="info-label">Location:</span>
            <span class="info-value">${patientContext.location}</span>
          </div>
        `
            : ""
        }
        <div class="info-row">
          <span class="info-label">Report Generated:</span>
          <span class="info-value">${timestamp}</span>
        </div>
      </div>

      <div class="messages-container">
        ${generateMessagesHTML(messages)}
      </div>

      <div class="disclaimer">
        <strong>⚠️ Medical Disclaimer:</strong> This report is for informational and research purposes only. 
        Always consult with a qualified medical professional before making any health decisions. 
        The information provided should not replace professional medical advice.
      </div>

      <div class="footer">
        <p>Generated by CuraLink Medical Research Assistant</p>
        <p style="margin-top: 8px; font-size: 11px;">This document contains confidential medical information. Keep it secure.</p>
      </div>
    </body>
    </html>
  `;

  return reportHTML;
}

/**
 * Convert messages to HTML for the report
 */
function generateMessagesHTML(messages) {
  return messages
    .map((msg, idx) => {
      if (msg.role === "user") {
        return `
          <div class="message user">
            <div class="message-role">You</div>
            <div class="message-content">${escapeHTML(msg.content)}</div>
          </div>
        `;
      }

      // Assistant message
      let parsed = null;
      if (typeof msg.content === "object") {
        parsed = msg.content;
      } else {
        try {
          parsed = JSON.parse(msg.content);
        } catch {
          parsed = null;
        }
      }

      if (!parsed) {
        return `
          <div class="message assistant">
            <div class="message-role">AI Assistant</div>
            <div class="message-content">${escapeHTML(msg.content)}</div>
          </div>
        `;
      }

      // Structured response
      let html = `
        <div class="message assistant">
          <div class="message-role">AI Assistant - Analysis</div>
          <div class="message-content">
      `;

      if (parsed.conditionOverview) {
        html += `
          <div class="section-title">📋 Condition Overview</div>
          <p>${escapeHTML(parsed.conditionOverview)}</p>
        `;
      }

      if (parsed.researchInsights?.length > 0) {
        html += `
          <div class="section-title">📖 Research Insights</div>
        `;
        parsed.researchInsights.forEach((insight) => {
          html += `
            <div class="insight">
              <div class="insight-text">${escapeHTML(insight.insight)}</div>
              ${
                insight.sourceRef
                  ? `<span class="source-ref">${escapeHTML(insight.sourceRef)}</span>`
                  : ""
              }
              ${
                insight.confidence
                  ? `<span class="confidence ${insight.confidence.toLowerCase()}">${insight.confidence}</span>`
                  : ""
              }
            </div>
          `;
        });
      }

      if (msg.trials?.length > 0) {
        html += `
          <div class="section-title">🏥 Clinical Trials</div>
        `;
        msg.trials.forEach((trial) => {
          html += `
            <div class="trial">
              <div class="trial-title">${escapeHTML(trial.title)}</div>
              <div><strong>Status:</strong> ${escapeHTML(trial.status)}</div>
              ${trial.phase ? `<div><strong>Phase:</strong> ${escapeHTML(trial.phase)}</div>` : ""}
              ${trial.location ? `<div><strong>Location:</strong> ${escapeHTML(trial.location)}</div>` : ""}
            </div>
          `;
        });
      }

      if (parsed.recommendation) {
        html += `
          <div class="section-title">💡 Recommendation</div>
          <p>${escapeHTML(parsed.recommendation)}</p>
        `;
      }

      html += `
            </div>
          </div>
        `;

      return html;
    })
    .join("");
}

/**
 * Escape HTML special characters
 */
function escapeHTML(text) {
  if (!text) return "";
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return String(text).replace(/[&<>"']/g, (m) => map[m]);
}
