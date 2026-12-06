/**
 * Sub-Store 远程脚本
 * 用法：脚本链接后面加 #name=你的订阅名称
 * 示例：https://raw.githubusercontent.com/xxx/singbox-inject.js#name=ikuuu_1211
 */

const { name } = $arguments;

async function operator(proxies = [], targetPlatform, context) {
  if (!name) {
    throw new Error("请在脚本链接后面加上 #name=你的订阅名称");
  }

  // 1. 主动拉取指定订阅的节点（sing-box 格式）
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
    throw new Error(`订阅「${name}」没有获取到任何节点`);
  }

  // 2. 获取模板内容
  let config;
  try {
    // 优先使用当前文件内容（你设置的远程模板）
    if (typeof $content === "string" && $content.trim().startsWith("{")) {
      config = JSON.parse($content);
    } else if (typeof $files !== "undefined" && $files[0]) {
      config = JSON.parse($files[0]);
    } else {
      // 兜底：直接拉取模板
      const res = await $.http.get({
        url: "https://raw.githubusercontent.com/westwolfster/sing-box/refs/heads/main/iPhone_tun_new.json"
      });
      config = typeof res.body === "string" ? JSON.parse(res.body) : res.body;
    }
  } catch (e) {
    throw new Error("解析模板失败: " + e.message);
  }

  // 3. 清理节点并提取 tag
  const nodeOutbounds = nodes.map((node, i) => {
    const n = { ...node };
    if (!n.tag) n.tag = n.name || `节点${i + 1}`;

    // 删除 Sub-Store 私有字段
    ["name", "id", "collectionName", "subscriptionName", "_collection", "_subName", "_noResolve", "extra", "raw"].forEach(k => delete n[k]);
    return n;
  });

  const nodeTags = nodeOutbounds.map(n => n.tag);

  // 4. 注入到模板的 Auto 分组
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

  // 5. 追加节点 outbound
  config.outbounds.push(...nodeOutbounds);

  return JSON.stringify(config, null, 2);
}
