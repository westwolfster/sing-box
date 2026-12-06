// 测试脚本：确认脚本是否执行 + 能否获取到订阅
const { name } = $arguments;

$content = JSON.stringify({
  message: "脚本已执行",
  传入的name参数: name || "没有获取到 name 参数",
  当前$content前50字符: ($content || "").substring(0, 50),
  是否有$files: typeof $files !== "undefined"
}, null, 2);
