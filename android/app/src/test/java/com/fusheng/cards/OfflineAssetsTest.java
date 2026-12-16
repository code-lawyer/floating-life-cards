package com.fusheng.cards;

import static org.junit.Assert.assertTrue;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertEquals;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.xml.parsers.DocumentBuilderFactory;
import org.junit.Test;
import org.w3c.dom.Element;

public class OfflineAssetsTest {
    private final Path web = Path.of("src/main/assets/public");

    private String read(Path file) throws IOException {
        return new String(Files.readAllBytes(file), StandardCharsets.UTF_8);
    }

    @Test
    public void entryPointsToLocallyPackagedScriptAndStyles() throws Exception {
        String html = read(web.resolve("index.html"));
        Matcher assets = Pattern.compile("(?:src|href)=\"([^\"]+\\.(?:css|js))\"").matcher(html);
        boolean script = false;
        boolean style = false;
        while (assets.find()) {
            String file = assets.group(1);
            assertTrue(file, file.startsWith("./assets/"));
            assertTrue(file, Files.size(web.resolve(file)) > 0);
            script |= file.endsWith(".js");
            style |= file.endsWith(".css");
        }
        assertTrue(script && style);
        assertFalse(read(web.getParent().resolve("capacitor.config.json")).contains("\"url\":"));
    }

    @Test
    public void legacyLaunchersKeepArtworkSeparateFromTheAdaptiveMask() throws Exception {
        Path resources = Path.of("src/main/res");
        String legacy = read(resources.resolve("mipmap-anydpi/ic_launcher.xml"));
        assertTrue(legacy.contains("@mipmap/legacy_card"));
        assertTrue(legacy.contains("android:inset=\"2dp\""));
        String adaptive = read(resources.resolve("mipmap-anydpi-v26/ic_launcher.xml"));
        assertTrue(adaptive.contains("@mipmap/ic_launcher_foreground"));
        assertTrue(adaptive.contains("@drawable/ic_launcher_monochrome"));
        for (String density : new String[] { "mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi" }) {
            assertTrue(Files.isRegularFile(resources.resolve("mipmap-" + density + "/legacy_card.png")));
        }
        assertTrue(Files.isRegularFile(resources.resolve("xml/config.xml")));
    }

    @Test
    public void splashKeepsSquareArtworkInsideSystemMask() throws Exception {
        Path resources = Path.of("src/main/res");
        String styles = read(resources.resolve("values/styles.xml"));
        assertTrue(styles.contains("name=\"windowSplashScreenAnimatedIcon\">@drawable/splash_mark"));
        Element item = (Element) DocumentBuilderFactory.newInstance().newDocumentBuilder()
            .parse(resources.resolve("drawable/splash_mark.xml").toFile()).getElementsByTagName("item").item(0);
        assertEquals("center", item.getAttribute("android:gravity"));
        assertEquals("@mipmap/ic_launcher_foreground", item.getAttribute("android:drawable"));
        String size = item.getAttribute("android:width");
        assertEquals(size, item.getAttribute("android:height"));
        assertTrue(size.matches("[1-9][0-9]*dp"));
        assertTrue(Integer.parseInt(size.replace("dp", "")) * Math.sqrt(2) <= 192);
        for (String density : new String[] { "mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi" }) {
            // PNG starts with an eight-byte signature, then the IHDR chunk.
            ByteBuffer icon = ByteBuffer.wrap(Files.readAllBytes(resources.resolve(
                "mipmap-" + density + "/ic_launcher_foreground.png")));
            assertEquals(density, 0x89504E470D0A1A0AL, icon.getLong(0));
            assertEquals(density, 0x49484452, icon.getInt(12));
            assertTrue(density, icon.getInt(16) > 0);
            assertEquals(density, icon.getInt(16), icon.getInt(20));
        }
    }

    @Test
    public void privacyNoticesAndArtworkAreAvailableOffline() throws Exception {
        assertTrue(read(web.resolve("THIRD-PARTY-NOTICES.txt")).contains("Copyright (c) Meta Platforms"));
        assertTrue(read(web.resolve("PRIVACY.md")).contains("浮生牌局"));
        assertTrue(Files.size(web.resolve("art/title-key-art-v1.webp")) > 0);
        assertTrue(Files.size(web.resolve("art/ending-key-art-v1.webp")) > 0);
    }
}
