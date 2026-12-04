"use client";

import { localityConfigs } from "../../_config";
import { LocalityList } from "../../_ui";

export default function CityListPage() {
  return <LocalityList config={localityConfigs.city} />;
}
