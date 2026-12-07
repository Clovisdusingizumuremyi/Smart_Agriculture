package com.smartagri.service;

import com.smartagri.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.Map;
import java.util.UUID;

/**
 * Stores uploaded crop images outside the web root under random names.
 * Only JPEG/PNG/WEBP are accepted and the content's magic bytes are verified,
 * so a renamed executable cannot be uploaded. Files are served only through an
 * authenticated endpoint after an ownership check.
 */
@Service
public class FileStorageService {
    private static final Map<String, String> ALLOWED = Map.of(
            "image/jpeg", ".jpg", "image/png", ".png", "image/webp", ".webp");
    private final Path root;

    public FileStorageService(@Value("${app.upload-dir}") String dir) throws IOException {
        this.root = Paths.get(dir).toAbsolutePath().normalize();
        Files.createDirectories(root);
    }

    public String storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) throw ApiException.badRequest("Please choose an image file");
        String ext = ALLOWED.get(file.getContentType());
        if (ext == null) throw ApiException.badRequest("Only JPEG, PNG or WEBP images are allowed");
        try {
            byte[] head = new byte[12];
            try (InputStream in = file.getInputStream()) {
                if (in.readNBytes(head, 0, 12) < 12 || !isImage(head)) throw ApiException.badRequest("File content is not a valid image");
            }
            String name = UUID.randomUUID() + ext;
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, root.resolve(name), StandardCopyOption.REPLACE_EXISTING);
            }
            return name;
        } catch (IOException e) {
            throw new ApiException(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR, "Could not store the file");
        }
    }

    /** Stores a bundled image (e.g. demo product photos from the classpath). */
    public String storeStream(InputStream in, String ext) throws IOException {
        String name = UUID.randomUUID() + ext;
        Files.copy(in, root.resolve(name), StandardCopyOption.REPLACE_EXISTING);
        return name;
    }

    public Resource load(String name) {
        Path p = root.resolve(name).normalize();
        if (!p.startsWith(root)) throw ApiException.forbidden(); // path traversal guard
        try {
            Resource r = new UrlResource(p.toUri());
            if (!r.exists()) throw ApiException.notFound("File");
            return r;
        } catch (MalformedURLException e) {
            throw ApiException.notFound("File");
        }
    }

    public Path path(String name) { return root.resolve(name).normalize(); }

    private static boolean isImage(byte[] b) {
        boolean jpg = (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8;
        boolean png = (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G';
        boolean webp = b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
        return jpg || png || webp;
    }
}
