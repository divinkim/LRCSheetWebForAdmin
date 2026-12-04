"use client";

import { localityConfigs } from "../../_config";
import { LocalityList } from "../../_ui";

export default function QuarterListPage() {
  return <LocalityList config={localityConfigs.quarter} />;
}
