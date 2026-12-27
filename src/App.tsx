import { useState } from "react";
import "./App.css";
import DefaultTextField from "./components/DefaultTextField";
import Label from "./components/Label";

function App() {
  const [value, setValue] = useState("");
  const [isError] = useState(false);
  return (
    <>
      <Label htmlFor="email">이메일</Label>
      <DefaultTextField
        id="email"
        onClick={() => setValue("")}
        placeholder="Type something"
        onChange={(e) => setValue(e.target.value)}
        value={value}
        iconPath="/icons/ic-cancel.svg"
        alt="입력 지우기"
        isError={isError}
        children="에러 메시지가 있습니다."
      />
      <Label htmlFor="email">주소</Label>
      <DefaultTextField
        id="email"
        onClick={() => setValue("")}
        placeholder="Type something"
        onChange={(e) => setValue(e.target.value)}
        value={value}
        iconPath="/icons/ic-cancel.svg"
        alt="입력 지우기"
        isError={isError}
        children="에러 메시지가 있습니다."
      />
    </>
  );
}

export default App;
