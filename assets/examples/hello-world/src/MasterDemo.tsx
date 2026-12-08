import React from "react";
import { Audio, CanvasElement, Series, Video } from '@rendiv/core';
import { HelloWorld } from "./HelloWorld";
import { SeriesDemo } from "./SeriesDemo";
import { TransitionsDemo } from "./TransitionsDemo";
import { ShowcaseDemo } from "./ShowcaseDemo";

export function MasterDemo(): React.ReactElement {
	return (
		<CanvasElement id="MasterDemo">
			<Series>
				<Series.Sequence durationInFrames={90}>
					<HelloWorld />
				</Series.Sequence>
				<Series.Sequence durationInFrames={270}>
					<SeriesDemo />
				</Series.Sequence>
				<Series.Sequence durationInFrames={280}>
					<TransitionsDemo />
				</Series.Sequence>
				<Series.Sequence durationInFrames={690}>
					<ShowcaseDemo />
				</Series.Sequence>
			</Series>
		
      <Series.Sequence durationInFrames={90} offset={0} name="sample.mp4" trackIndex={2}>
        <Video src="/sample.mp4" />
      </Series.Sequence>

      <Series.Sequence durationInFrames={90} offset={0} name="arrow_aaa.ogg" trackIndex={2}>
        <Audio src="/audio/arrow_aaa.ogg" />
      </Series.Sequence>
</CanvasElement>
	);
}
