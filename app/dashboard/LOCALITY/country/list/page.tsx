"use client";

import { localityConfigs } from "../../_config";
import { LocalityList } from "../../_ui";

export default function CountryListPage() {
  return <LocalityList config={localityConfigs.country} />;
}
