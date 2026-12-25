// ============================================================================
// Google Calendar & iCalendar (.ics) Event Export Utilities
// ============================================================================

function formatIsoForCalendar(isoString: string): string {
  const d = new Date(isoString);
  return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

export function createGoogleCalendarUrl(
  title: string,
  startIso: string,
  endIso: string,
  details: string,
  location?: string
): string {
  const start = formatIsoForCalendar(startIso);
  const end = formatIsoForCalendar(endIso);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${start}/${end}`,
    details,
    location: location || 'Google Meet',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadIcsFile(
  title: string,
  startIso: string,
  endIso: string,
  details: string,
  location?: string
) {
  const start = formatIsoForCalendar(startIso);
  const end = formatIsoForCalendar(endIso);
  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DreamConnect//College ASIP Mentorship//EN',
    'BEGIN:VEVENT',
    `SUMMARY:${title}`,
    `DESCRIPTION:${details.replace(/\n/g, '\\n')}`,
    `LOCATION:${location || 'Google Meet'}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.ics`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
