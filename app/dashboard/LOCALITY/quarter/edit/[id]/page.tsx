"use client";

import { localityConfigs } from "../../../_config";
import { LocalityEdit } from "../../../_ui";

export default function EditQuarterPage() {
  return <LocalityEdit config={localityConfigs.quarter} />;
}
