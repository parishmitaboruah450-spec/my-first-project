import { Composition } from "remotion";
import { SchoolMythsVideo } from "./Composition";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="SchoolMyths"
      component={SchoolMythsVideo}
      durationInFrames={1260}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};
