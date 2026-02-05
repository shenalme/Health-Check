
import { GlucoseReading, ReadingSlot } from "../types";

const slotOrder = [
  ReadingSlot.FASTING,
  ReadingSlot.BEFORE_BREAKFAST,
  ReadingSlot.AFTER_BREAKFAST,
  ReadingSlot.BEFORE_LUNCH,
  ReadingSlot.AFTER_LUNCH,
  ReadingSlot.BEFORE_DINNER,
  ReadingSlot.AFTER_DINNER
];

/**
 * Generates a CSV string from the readings and triggers a download.
 */
export const exportToCSV = (readings: GlucoseReading[]) => {
  const headers = ['Date', ...slotOrder, 'Daily Average', 'Notes'];
  
  const rows = readings.map(r => {
    const vals = slotOrder.map(slot => r.readings[slot] || '');
    const numericVals = slotOrder.map(slot => r.readings[slot]).filter(v => v !== undefined) as number[];
    const avg = numericVals.length > 0 ? (numericVals.reduce((a, b) => a + b, 0) / numericVals.length).toFixed(1) : '0';
    
    return [
      r.date,
      ...vals,
      avg,
      `"${(r.notes || '').replace(/"/g, '""')}"`
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `GlucoTrack_Export_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Returns a string containing the Google Apps Script code for the user to paste.
 */
export const getGoogleAppsScriptCode = (username: string) => {
  return `
/**
 * GlucoTrack Pro - Live Sync Script for ${username}
 * 
 * 1. Open a Google Sheet.
 * 2. Go to Extensions > Apps Script.
 * 3. Delete existing code and paste this.
 * 4. Click 'Deploy' > 'New Deployment'.
 * 5. Select 'Web App'.
 * 6. Set 'Execute as' to 'Me' and 'Who has access' to 'Anyone'.
 * 7. Copy the Web App URL into your GlucoTrack Dashboard.
 */

function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = JSON.parse(e.postData.contents);
  
  // Clear existing data (optional, or append new)
  // sheet.clear(); 
  
  // Set Headers if empty
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Date', 'Fasting', 'Before Breakfast', 'After Breakfast', 'Before Lunch', 'After Lunch', 'Before Dinner', 'After Dinner', 'Notes']);
  }

  // Find and update or append
  data.forEach(function(row) {
    sheet.appendRow([
      row.date,
      row['Fasting'] || '',
      row['Before Breakfast'] || '',
      row['After Breakfast'] || '',
      row['Before Lunch'] || '',
      row['After Lunch'] || '',
      row['Before Dinner'] || '',
      row['After Dinner'] || '',
      row.notes || ''
    ]);
  });

  return ContentService.createTextOutput("Success").setMimeType(ContentService.MimeType.TEXT);
}
  `.trim();
};

export const syncToGoogleSheets = async (url: string, readings: GlucoseReading[]): Promise<void> => {
  if (!url) throw new Error("Sync URL is required");

  const payload = readings.map(r => ({
    date: r.date,
    ...r.readings,
    notes: r.notes || ""
  }));

  await fetch(url, {
    method: 'POST',
    mode: 'no-cors',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
};
