import React from "react";
type Props = {
  uncompletedCount: number;
};

const WelcomeMessage = (props: Props) => {
  const currentTime = new Date();
  const greeting =
    currentTime.getHours() < 12 ? "おはようございます" : "こんにちは";

  return (
    <div className="text-blue-700">
      {greeting},
      現在の未完了タスクは{props.uncompletedCount}です。
    </div>
  );
};

export default WelcomeMessage;
