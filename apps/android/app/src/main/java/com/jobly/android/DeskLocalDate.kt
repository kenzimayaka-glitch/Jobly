package com.jobly.android

import java.time.DateTimeException
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

private val frenchDate = DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.FRANCE)
private val englishDate = DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.UK)
private val frenchDateTime = DateTimeFormatter.ofPattern("d MMMM yyyy 'à' HH:mm", Locale.FRANCE)
private val englishDateTime = DateTimeFormatter.ofPattern("d MMMM yyyy 'at' HH:mm", Locale.UK)

/** Display only. A calendar date has no time zone. An instant belongs to the device's zone. */
internal fun deskLocalDate(
    raw: String,
    t: DeskLanguage,
    showTime: Boolean = true,
    zone: ZoneId = ZoneId.systemDefault()
): String {
    val value = raw.trim()
    if (value.isEmpty()) return ""
    val date = if (t.english) englishDate else frenchDate
    return try {
        if (value.length == 10) {
            LocalDate.parse(value).format(date)
        } else {
            // A local timestamp with no supplied offset is already a wall-clock time.
            val parsed = DateTimeFormatter.ISO_DATE_TIME.parse(value)
            val local = if (parsed.isSupported(java.time.temporal.ChronoField.OFFSET_SECONDS))
                OffsetDateTime.from(parsed).atZoneSameInstant(zone).toLocalDateTime()
            else LocalDateTime.from(parsed)
            local.format(if (!showTime) date else if (t.english) englishDateTime else frenchDateTime)
        }
    } catch (_: DateTimeException) {
        t("Date indisponible", "Date unavailable")
    }
}

// Older CV revisions may carry an opaque version identifier instead of a timestamp.
internal fun deskCvVersion(raw: String, t: DeskLanguage): String =
    if (raw.getOrNull(4) == '-' && raw.getOrNull(7) == '-' && raw.take(4).all { it.isDigit() })
        deskLocalDate(raw, t, showTime = false)
    else raw.take(10)
