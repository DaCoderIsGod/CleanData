import io
import re
from datetime import datetime
from typing import Any

import pandas as pd
from pandas.api.types import is_numeric_dtype

DEFAULT_RULES = {
    "normalize_dates": True,
    "normalize_numbers": True,
    "normalize_text": True,
    "deduplicate_rows": True,
}

_NUMBER_PATTERN = re.compile(r"^[+-]?\d+(?:\.\d+)?$")
_YEARLESS_DATE_FORMATS = ("%b %d", "%B %d", "%m/%d", "%m-%d")


def _is_missing(value: Any) -> bool:
    missing = pd.isna(value)
    return bool(missing) if isinstance(missing, bool) else False


def _parse_date(value: Any) -> str | None:
    if _is_missing(value):
        return None
    text = str(value).strip()
    if not text or _NUMBER_PATTERN.fullmatch(text):
        return None

    for date_format in _YEARLESS_DATE_FORMATS:
        try:
            return datetime.strptime(text, date_format).replace(year=2024).strftime("%Y-%m-%d")
        except ValueError:
            continue

    parsed = pd.to_datetime(text, format="mixed", errors="coerce")
    if pd.isna(parsed):
        return None
    return parsed.strftime("%Y-%m-%d")


def _parse_number(value: Any) -> float | None:
    if _is_missing(value):
        return None
    text = str(value).strip()
    if not text:
        return None

    negative = text.startswith("(") and text.endswith(")")
    text = re.sub(r"usd", "", text, flags=re.IGNORECASE)
    text = text.replace("$", "").replace("₹", "").replace(",", "").strip()
    if negative:
        text = f"-{text[1:-1].strip()}"

    parsed = pd.to_numeric(text, errors="coerce")
    if pd.isna(parsed):
        return None
    return float(parsed)


def _normalize_text(value: Any) -> Any:
    if not isinstance(value, str):
        return value
    return " ".join(value.split()).title()


def _as_json_rows(frame: pd.DataFrame) -> list[dict[str, Any]]:
    serializable = frame.astype(object).where(pd.notna(frame), None)
    records = serializable.to_dict(orient="records")
    return [{str(key): value for key, value in row.items()} for row in records]


def clean_dataframe(
    source: pd.DataFrame,
    rules: dict[str, bool] | None = None,
) -> dict[str, Any]:
    options = {**DEFAULT_RULES, **(rules or {})}
    frame = source.copy()
    frame.columns = [str(column) for column in frame.columns]
    frame = frame.replace(r"^\s*$", pd.NA, regex=True).dropna(how="all")

    duplicates_removed = 0
    if options["deduplicate_rows"]:
        original_count = len(frame)
        frame = frame.drop_duplicates()
        duplicates_removed = original_count - len(frame)

    for column in frame.columns:
        values = frame[column]
        non_null = values.dropna()
        if non_null.empty:
            continue

        if not is_numeric_dtype(values.dtype):
            if options["normalize_dates"]:
                parsed_dates = non_null.map(_parse_date)
                if parsed_dates.notna().mean() > 0.70:
                    normalized = values.map(_parse_date)
                    frame[column] = pd.Series(normalized, index=frame.index, dtype="string")
                    continue

            if options["normalize_numbers"]:
                parsed_numbers = non_null.map(_parse_number)
                if parsed_numbers.notna().mean() > 0.80:
                    normalized = values.map(_parse_number)
                    frame[column] = pd.to_numeric(
                        pd.Series(normalized, index=frame.index),
                        errors="coerce",
                    )
                    continue

            if options["normalize_text"]:
                frame[column] = values.map(_normalize_text)

    numeric_columns = [
        column
        for column in frame.columns
        if is_numeric_dtype(frame[column].dtype) and frame[column].notna().any()
    ]
    numeric_column = numeric_columns[0] if numeric_columns else None
    numeric_total = (
        float(frame[numeric_column].sum())
        if numeric_column is not None
        else None
    )

    return {
        "columns": list(frame.columns),
        "rows": _as_json_rows(frame),
        "stats": {
            "rows": int(len(frame)),
            "duplicates_removed": int(duplicates_removed),
            "nulls_cleaned": int(frame.isna().sum().sum()),
            "numeric_total": numeric_total,
            "numeric_column": numeric_column,
        },
    }


def clean_rows(
    rows: list[dict[str, Any]],
    rules: dict[str, bool] | None = None,
) -> dict[str, Any]:
    return clean_dataframe(pd.DataFrame(rows), rules)


def clean_csv(
    csv_text: str,
    rules: dict[str, bool] | None = None,
) -> dict[str, Any]:
    try:
        frame = pd.read_csv(
            io.StringIO(csv_text),
            dtype=str,
            keep_default_na=False,
            skip_blank_lines=False,
        )
    except (pd.errors.EmptyDataError, pd.errors.ParserError) as error:
        raise ValueError(f"Could not read CSV: {error}") from error
    return clean_dataframe(frame, rules)
