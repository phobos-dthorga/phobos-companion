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

/// The person's own day and its minute, by this computer's clock and its place.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Local {
    /// Days since 1 January 1970.
    pub day: i64,
    /// Minutes since midnight.
    pub minute: u16,
}

/// Now, where the person is; None when it can't be read.
#[cfg(windows)]
pub fn local() -> Option<Local> {
    // SAFETY: it takes nothing and only answers.
    let now = unsafe { windows::Win32::System::SystemInformation::GetLocalTime() };
    let day = days_since_1970(i64::from(now.wYear), i64::from(now.wMonth), i64::from(now.wDay));
    Some(Local { day, minute: now.wHour * 60 + now.wMinute })
}

#[cfg(not(windows))]
pub fn local() -> Option<Local> {
    let said = std::process::Command::new("date").arg("+%Y %m %d %H %M").output().ok()?;
    let said = String::from_utf8(said.stdout).ok()?;
    let parts: Vec<i64> = said.split_whitespace().filter_map(|part| part.parse().ok()).collect();
    let [year, month, day, hour, minute] = parts[..] else { return None };
    Some(Local { day: days_since_1970(year, month, day), minute: u16::try_from(hour * 60 + minute).ok()? })
}

/// The minute of the person's own day; None when it can't be read.
pub fn minute_of_the_day() -> Option<u16> {
    local().map(|now| now.minute)
}

/// A date as days since 1 January 1970 (Howard Hinnant's days-from-civil arithmetic).
fn days_since_1970(year: i64, month: i64, day: i64) -> i64 {
    let year = year - i64::from(month <= 2);
    let era = year.div_euclid(400);
    let year_of_era = year - era * 400;
    let day_of_year = (153 * (month + if month > 2 { -3 } else { 9 }) + 2) / 5 + day - 1;
    era * 146_097 + year_of_era * 365 + year_of_era / 4 - year_of_era / 100 + day_of_year - 719_468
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_date_is_the_day_format_utc_writes() {
        assert_eq!(days_since_1970(1970, 1, 1), 0);
        for day in (0..40_000).step_by(13) {
            let said = format_utc(day * 86_400);
            let part = |from: usize, to: usize| said[from..to].parse::<i64>().unwrap();
            assert_eq!(days_since_1970(part(0, 4), part(5, 7), part(8, 10)), day as i64, "{said}");
        }
    }

    #[test]
    fn the_persons_day_is_within_one_of_utcs() {
        let now = local().expect("a clock");
        assert!((now.day - (now_unix() / 86_400) as i64).abs() <= 1);
        assert!(now.minute < 1440);
    }
}
