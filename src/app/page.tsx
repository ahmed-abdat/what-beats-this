import { Suspense } from "react";
import Game from "./game";

export default function Home() {
  return (
    <Suspense>
      <Game />
    </Suspense>
  );
}
