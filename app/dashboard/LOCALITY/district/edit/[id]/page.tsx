"use client";

import { localityConfigs } from "../../../_config";
import { LocalityEdit } from "../../../_ui";

export default function EditDistrictPage() {
  return <LocalityEdit config={localityConfigs.district} />;
}
