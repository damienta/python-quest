import type { Dispatch, SetStateAction } from "react";
import type { Profile, schedule, stats } from "./progress";
import type { Status } from "./sync";
export type Props = {
  p: Profile;
  day: string;
  set: Dispatch<SetStateAction<Profile>>;
  info: ReturnType<typeof stats>;
  plan: ReturnType<typeof schedule>;
  account?: { email: string; status: Status; signOut: () => void };
};
