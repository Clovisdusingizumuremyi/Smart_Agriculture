package com.smartagri.service;

import com.smartagri.exception.ApiException;
import com.smartagri.model.StoredFile;
import com.smartagri.repository.StoredFileRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.Map;
import java.util.UUID;

/**
 * Stores uploaded images under random names in the database (table stored_files), so they survive
 * restarts on hosts with a temporary disk. Only JPEG/PNG/WEBP are accepted and the content's magic
 * bytes are verified, so a renamed executable cannot be uploaded. Files are served only through
 * endpoints that check access (product photos are public once attached to a product).
 * Images saved on disk by older versions (app.upload-dir) are still readable.
 */
@Service
public class FileStorageService {
    private static final Map<String, String> ALLOWED = Map.of(
            "image/jpeg", ".jpg", "image/png", ".png", "image/webp", ".webp");
    private static final Map<String, String> TYPE_BY_EXT = Map.of(
            ".jpg", "image/jpeg", ".png", "image/png", ".webp", "image/webp");
    private static final int MAX_BYTES = 5 * 1024 * 1024;
    private final Path legacyRoot;
    private final StoredFileRepository repo;

    public FileStorageService(@Value("${app.upload-dir}") String dir, StoredFileRepository repo) {
        this.legacyRoot = Paths.get(dir).toAbsolutePath().normalize();
        this.repo = repo;
    }

    public String storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) throw ApiException.badRequest("Please choose an image file");
        String ext = ALLOWED.get(file.getContentType());
        if (ext == null) throw ApiException.badRequest("Only JPEG, PNG or WEBP images are allowed");
        try {
            byte[] data = file.getBytes();
            if (data.length > MAX_BYTES) throw ApiException.badRequest("File is too large (max 5 MB)");
            if (data.length < 12 || !isImage(data)) throw ApiException.badRequest("File content is not a valid image");
            return save(data, ext);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not store the file");
        }
    }

    /** Stores a bundled image (e.g. demo product photos from the classpath). */
    public String storeStream(InputStream in, String ext) throws IOException {
        return save(in.readAllBytes(), ext);
    }

    private String save(byte[] data, String ext) {
        StoredFile f = new StoredFile();
        f.setName(UUID.randomUUID() + ext);
        f.setContentType(TYPE_BY_EXT.getOrDefault(ext, "application/octet-stream"));
        f.setSizeBytes(data.length);
        f.setData(data);
        return repo.save(f).getName();
    }

    public Resource load(String name) {
        var stored = repo.findById(name);
        if (stored.isPresent()) {
            return new ByteArrayResource(stored.get().getData()) {
                @Override public String getFilename() { return name; }
            };
        }
        Path p = legacyRoot.resolve(name).normalize();
        if (!p.startsWith(legacyRoot)) throw ApiException.forbidden(); // path traversal guard
        try {
            Resource r = new UrlResource(p.toUri());
            if (!r.exists()) throw ApiException.notFound("File");
            return r;
        } catch (MalformedURLException e) {
            throw ApiException.notFound("File");
        }
    }

    private static boolean isImage(byte[] b) {
        boolean jpg = (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8;
        boolean png = (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G';
        boolean webp = b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
        return jpg || png || webp;
    }
}
