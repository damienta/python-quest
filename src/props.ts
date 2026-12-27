import type { Dispatch, SetStateAction } from "react";
import type { Profile, schedule, stats } from "./progress";
export type Props = {
  p: Profile;
  day: string;
  set: Dispatch<SetStateAction<Profile>>;
  info: ReturnType<typeof stats>;
  plan: ReturnType<typeof schedule>;
};
