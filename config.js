/* The only setting the site needs.
   Paste the ID of the Google Sheet that holds the data between the quotes.
   The ID is the long string in the sheet's address:
   https://docs.google.com/spreadsheets/d/THIS_PART/edit
   Leave it empty to use the copy of the data stored in the /data folder. */
window.TRACKER_CONFIG = {
  sheetId: "1FzzrrISILMmy_ll1dZyodH9IdZWFUZNgKxgqYqOyvTg",
  // tab names in the sheet; they must match the file names in /data
  tabs: ["bioeconomy_series","targets","segments","subsegments","regions","state_metrics","metric_sources",
         "union_policies","state_policies","tracker","map_anchors","programmes","dbt_budget",
         "investment_stage","investment_sector","investment_region","investment_city","investment_year",
         "birac_programmes","regulators","reforms","model_parameters","headlines"]
};
