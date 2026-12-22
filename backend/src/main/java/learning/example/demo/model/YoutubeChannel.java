package learning.example.demo.model;

import jakarta.persistence.*;
import org.hibernate.annotations.UuidGenerator;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name = "youtube_channels")
public class YoutubeChannel {
    @Id @GeneratedValue @UuidGenerator private UUID id;
    @Column(nullable = false, length = 160) private String name;
    @Column(name = "channel_url", nullable = false, unique = true, length = 500) private String channelUrl;
    @Column(name = "playlist_url", length = 500) private String playlistUrl;
    @Column(nullable = false, length = 100) private String category;
    @Column(nullable = false) private boolean approved;
    @Column(nullable = false) private boolean visible;
    @Column(name = "created_at", nullable = false) private Instant createdAt = Instant.now();
    @Column(name = "updated_at", nullable = false) private Instant updatedAt = Instant.now();
    protected YoutubeChannel() {}
    public YoutubeChannel(String name, String channelUrl, String playlistUrl, String category, boolean approved, boolean visible) { this.name=name; this.channelUrl=channelUrl; this.playlistUrl=playlistUrl; this.category=category; this.approved=approved; this.visible=visible; }
    public UUID getId(){return id;} public String getName(){return name;} public String getChannelUrl(){return channelUrl;} public String getPlaylistUrl(){return playlistUrl;} public String getCategory(){return category;} public boolean isApproved(){return approved;} public boolean isVisible(){return visible;}
    public void update(String name,String channelUrl,String playlistUrl,String category,boolean approved,boolean visible){this.name=name;this.channelUrl=channelUrl;this.playlistUrl=playlistUrl;this.category=category;this.approved=approved;this.visible=visible;this.updatedAt=Instant.now();}
}
