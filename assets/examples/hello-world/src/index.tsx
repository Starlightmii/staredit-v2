import React from "react";
import { setRootComponent, Composition, Folder } from "@rendiv/core";
import { HelloWorld } from "./HelloWorld";
import { SeriesDemo } from "./SeriesDemo";
import { ShowcaseDemo } from "./ShowcaseDemo";
import { TransitionsDemo } from "./TransitionsDemo";
import { OffthreadVideoDemo } from "./OffthreadVideoDemo";
import { NoiseDemo } from "./NoiseDemo";
import { ShapesDemo } from "./ShapesDemo";
import { MotionBlurDemo } from "./MotionBlurDemo";
import { FontsDemo } from "./FontsDemo";
import { LottieDemo } from "./LottieDemo";
import { ThreeDemo } from "./ThreeDemo";
import { GifDemo } from "./GifDemo";
import { CaptionsDemo } from "./CaptionsDemo";
import { VideoSequencesDemo } from "./VideoSequencesDemo";
import { MasterDemo } from "./MasterDemo";
import { TextDemo } from "./TextDemo";
import { EffectsDemo } from "./EffectsDemo";
import { SceneDemo } from "./SceneDemo";
import { ILoveU } from "./ILoveU";
import { LoveProposal } from "./LoveProposal";
import { PankajMoonlightLoveStory } from "./PankajMoonlightLoveStory";
import { Monography3DLoveStory } from "./Monography3DLoveStory";
import { PankajNegative } from "./PankajNegative";
import { MeowNegative } from "./MeowNegative";
import { AakashRun } from "./AakashRun";
import { RainbowMicro } from "./RainbowMicro";
import ZeroTwoIntro from "./ZeroTwoIntro";
import { NeurostarShowcase } from "./NeurostarShowcase";
import neurostarTimings from "./neurostar-timings.json";
import SadIntrovertBoy from "./SadIntrovertBoy";

const Root: React.FC = () => {
  return (
    <>
      <Composition id="MasterDemo" component={MasterDemo} durationInFrames={1330} fps={30} width={1920} height={1080} />

      <Folder name="Demos">
        <Composition id="SceneDemo" component={SceneDemo} durationInFrames={660} fps={30} width={1920} height={1080} />
        <Composition id="ShowcaseDemo" component={ShowcaseDemo} durationInFrames={690} fps={30} width={1920} height={1080} />
        <Composition id="SeriesDemo" component={SeriesDemo} durationInFrames={270} fps={30} width={1920} height={1080} />
        <Composition id="HelloWorld" component={HelloWorld} durationInFrames={90} fps={30} width={1920} height={1080} />
      </Folder>

      <Folder name="Text">
        <Composition id="TextDemo" component={TextDemo} durationInFrames={620} fps={30} width={1920} height={1080} />
      </Folder>

      <Folder name="Effects">
        <Composition id="EffectsDemo" component={EffectsDemo} durationInFrames={550} fps={30} width={1920} height={1080} />
        <Composition id="CaptionsDemo" component={CaptionsDemo} durationInFrames={150} fps={30} width={1920} height={1080} />
        <Composition id="FontsDemo" component={FontsDemo} durationInFrames={150} fps={30} width={1920} height={1080} />
        <Composition id="MotionBlurDemo" component={MotionBlurDemo} durationInFrames={150} fps={30} width={1920} height={1080} />
        <Composition id="VideoSequencesDemo" component={VideoSequencesDemo} durationInFrames={300} fps={30} width={1920} height={1080} />
      </Folder>

      <Folder name="Shapes">
        <Composition id="ShapesDemo" component={ShapesDemo} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="NoiseDemo" component={NoiseDemo} durationInFrames={150} fps={30} width={1920} height={1080} />
      </Folder>

      <Folder name="Transitions">
        <Composition id="TransitionsDemo" component={TransitionsDemo} durationInFrames={520} fps={30} width={1920} height={1080} />
      </Folder>

      <Folder name="Media">
        <Composition id="GifDemo" component={GifDemo} durationInFrames={150} fps={30} width={1920} height={1080} />
        <Composition id="LottieDemo" component={LottieDemo} durationInFrames={120} fps={30} width={1920} height={1080} />
        <Composition id="ThreeDemo" component={ThreeDemo} durationInFrames={150} fps={30} width={1920} height={1080} />
        <Composition id="OffthreadVideoDemo" component={OffthreadVideoDemo} durationInFrames={180} fps={30} width={1920} height={1080} />
      </Folder>

      <Folder name="Love">
        <Composition id="ILoveU" component={ILoveU} durationInFrames={180} fps={30} width={1920} height={1080} />
        <Composition id="LoveProposal" component={LoveProposal} durationInFrames={300} fps={30} width={1920} height={1080} />
        <Composition id="PankajMoonlightLoveStory" component={PankajMoonlightLoveStory} durationInFrames={898} fps={30} width={1080} height={1920} />
        <Composition id="Monography3DLoveStory" component={Monography3DLoveStory} durationInFrames={859} fps={30} width={1080} height={1920} />
      </Folder>

      <Folder name="Showcase">
        <Composition id="NeurostarShowcase" component={NeurostarShowcase} durationInFrames={neurostarTimings.totalFrames} fps={120} width={1920} height={1080} />
      </Folder>

      <Folder name="Characters">
        <Composition id="PankajNegative" component={PankajNegative} durationInFrames={900} fps={30} width={1920} height={1080} />
        <Composition id="MeowNegative" component={MeowNegative} durationInFrames={900} fps={30} width={1920} height={1080} />
        <Composition id="AakashRun" component={AakashRun} durationInFrames={900} fps={30} width={1920} height={1080} />
        <Composition id="RainbowMicro" component={RainbowMicro} durationInFrames={900} fps={30} width={1080} height={1920} />
        <Composition id="SadIntrovertBoy" component={SadIntrovertBoy} durationInFrames={750} fps={30} width={1080} height={1920} />
      </Folder>
    </>
  );
};

setRootComponent(Root);
