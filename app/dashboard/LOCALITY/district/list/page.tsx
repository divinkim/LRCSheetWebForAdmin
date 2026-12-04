"use client";

import { localityConfigs } from "../../_config";
import { LocalityList } from "../../_ui";

export default function DistrictListPage() {
  return <LocalityList config={localityConfigs.district} />;
}
