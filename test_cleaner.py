import unittest

import pandas as pd

from cleaner import clean_csv, clean_dataframe, clean_rows
from sample_data import SAMPLE_ROWS


class CleanerTests(unittest.TestCase):
    def test_sample_cleans_unknown_weekly_order_columns(self):
        result = clean_rows(SAMPLE_ROWS)

        self.assertEqual(result["columns"], ["order_dt", "cust.", "total $", "state"])
        self.assertEqual(result["stats"]["rows"], 11)
        self.assertEqual(result["stats"]["duplicates_removed"], 1)
        self.assertEqual(result["stats"]["numeric_column"], "total $")
        self.assertEqual(result["rows"][0]["order_dt"], "2024-03-04")
        self.assertEqual(result["rows"][0]["total $"], 1240.0)

    def test_titanic_like_csv_detects_dates_numbers_and_text(self):
        csv_text = """PassengerId,Name,Age,Fare,Joined,Notes
1,"  ALICE   DOE ",22,"$7.25",01/02/2020,"  nice  person "
2,BOB SMITH,38,"₹10.00",2020-03-04,traveler
3,Chris,27,12 usd,Mar 5 2021,traveler
4,Deb,45,20,03/06/2022,traveler
5,Eve,31,5,July 7 2023,
6,Frank,N/A,invalid,not a date,traveler
1,"  ALICE   DOE ",22,"$7.25",01/02/2020,"  nice  person "
,,,,,
"""
        result = clean_csv(csv_text)

        self.assertEqual(result["columns"], ["PassengerId", "Name", "Age", "Fare", "Joined", "Notes"])
        self.assertEqual(result["stats"]["rows"], 6)
        self.assertEqual(result["stats"]["duplicates_removed"], 1)
        self.assertEqual(result["rows"][0]["Name"], "Alice Doe")
        self.assertEqual(result["rows"][0]["Fare"], 7.25)
        self.assertEqual(result["rows"][0]["Joined"], "2020-01-02")
        self.assertEqual(result["rows"][2]["Joined"], "2021-03-05")
        self.assertEqual(result["stats"]["numeric_column"], "PassengerId")
        self.assertEqual(result["stats"]["numeric_total"], 21.0)
        self.assertEqual(result["stats"]["nulls_cleaned"], 4)

    def test_plain_numbers_are_not_dates_and_thresholds_are_strict(self):
        frame = pd.DataFrame({"codes": ["2020", "2021", "2022", "2023", "text"]})
        result = clean_dataframe(frame)

        self.assertTrue(all(isinstance(row["codes"], str) for row in result["rows"]))
        self.assertEqual(result["stats"]["numeric_column"], None)


if __name__ == "__main__":
    unittest.main()
