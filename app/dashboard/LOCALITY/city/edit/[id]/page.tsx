"use client";

import { localityConfigs } from "../../../_config";
import { LocalityEdit } from "../../../_ui";

export default function EditCityPage() {
  return <LocalityEdit config={localityConfigs.city} />;
}
