/**
 * Sub-Store 文件脚本
 * 用法：远程链接后面加 #name=ikuuu_1211
 * 示例：https://raw.githubusercontent.com/westwolfster/sing-box/refs/heads/main/singbox-inject.js#name=ikuuu_1211
 */

const { name } = $arguments;

(async () => {
  if (!name) {
    throw new Error("请在脚本链接后面加上 #name=你的订阅名称，例如 #name=ikuuu_1211");
  }

  // 1. 获取模板
  let config;
  try {
    config = JSON.parse($content ?? $files[0]);
  } catch (e) {
    throw new Error("模板解析失败: " + e.message);
  }

  // 2. 拉取订阅节点（sing-box 格式）
  let nodes = [];
  try {
    nodes = await produceArtifact({
      name: name,
      type: "subscription",
      platform: "sing-box",
      produceType: "internal"
    });
  } catch (e) {
    throw new Error(`获取订阅「${name}」失败: ${e.message}`);
  }

  if (!nodes || nodes.length === 0) {
    throw new Error(`订阅「${name}」没有节点`);
  }

  // 3. 清理并准备节点
  const nodeOutbounds = nodes.map((node, i) => {
    const n = { ...node };
    if (!n.tag) n.tag = n.name || `节点${i + 1}`;
    // 删除私有字段
    ["name", "id", "collectionName", "subscriptionName", "_collection", "_subName", "_noResolve", "extra", "raw"].forEach(k => delete n[k]);
    return n;
  });

  const nodeTags = nodeOutbounds.map(n => n.tag);

  // 4. 注入到 Auto 分组
  const auto = config.outbounds?.find(o => o.tag === "Auto");
  if (auto) {
    auto.outbounds = nodeTags;
  } else {
    config.outbounds = config.outbounds || [];
    config.outbounds.push({
      tag: "Auto",
      type: "urltest",
      outbounds: nodeTags,
      url: "https://www.gstatic.com/generate_204",
      interval: "3m",
      tolerance: 75
    });
  }

  // 5. 追加节点
  config.outbounds.push(...nodeOutbounds);

  // 6. 关键：必须赋值给 $content
  $content = JSON.stringify(config, null, 2);
})();
