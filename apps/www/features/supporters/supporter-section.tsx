import shippedRoster from "../../public/supporters.json";
import { supporterPageSize, visibleSupporters } from "./roster";
import { SupporterBoard } from "./supporter-board";

// Put the same first page in the server HTML and the first client render.
// Large rolls stay out of the JavaScript bundle. The board fetches the current
// roll (or its published snapshot) when a reader approaches the cork.
const initialMembers = visibleSupporters(shippedRoster).slice(0, supporterPageSize);

export function SupporterSection() {
  return <SupporterBoard initialMembers={initialMembers} />;
}
