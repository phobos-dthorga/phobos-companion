//! Times as the kit reads them: ISO 8601 in UTC, "2026-11-17T12:05:00Z".

use std::time::{SystemTime, UNIX_EPOCH};

/// Now, in seconds since 1970.
pub fn now_unix() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_secs())
}

/// Now, as the kit reads it.
pub fn now_utc() -> String {
    format_utc(now_unix())
}

/// The minute of the person's own day, by this computer's clock and its place; None when it can't be read.
#[cfg(windows)]
pub fn minute_of_the_day() -> Option<u16> {
    // SAFETY: it takes nothing and only answers.
    let now = unsafe { windows::Win32::System::SystemInformation::GetLocalTime() };
    Some(now.wHour * 60 + now.wMinute)
}

#[cfg(not(windows))]
pub fn minute_of_the_day() -> Option<u16> {
    let said = std::process::Command::new("date").arg("+%H:%M").output().ok()?;
    let said = String::from_utf8(said.stdout).ok()?;
    let (hour, minute) = said.trim().split_once(':')?;
    Some(hour.parse::<u16>().ok()? * 60 + minute.parse::<u16>().ok()?)
}

/// Seconds since 1970 as an ISO time in UTC (Howard Hinnant's civil-from-days arithmetic).
pub fn format_utc(seconds: u64) -> String {
    let days = (seconds / 86_400) as i64;
    let rest = seconds % 86_400;
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let day_of_era = z - era * 146_097;
    let year_of_era = (day_of_era - day_of_era / 1460 + day_of_era / 36_524 - day_of_era / 146_096) / 365;
    let day_of_year = day_of_era - (365 * year_of_era + year_of_era / 4 - year_of_era / 100);
    let month_index = (5 * day_of_year + 2) / 153;
    let day = day_of_year - (153 * month_index + 2) / 5 + 1;
    let month = if month_index < 10 { month_index + 3 } else { month_index - 9 };
    let year = year_of_era + era * 400 + i64::from(month <= 2);
    format!("{year:04}-{month:02}-{day:02}T{:02}:{:02}:{:02}Z", rest / 3600, rest % 3600 / 60, rest % 60)
}
