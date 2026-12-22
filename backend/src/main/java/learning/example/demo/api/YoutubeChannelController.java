package learning.example.demo.api;
import jakarta.validation.Valid; import jakarta.validation.constraints.*; import learning.example.demo.model.YoutubeChannel; import learning.example.demo.repository.YoutubeChannelRepository; import org.springframework.http.HttpStatus; import org.springframework.web.bind.annotation.*; import java.util.List; import java.util.UUID;
@RestController @RequestMapping("/api") public class YoutubeChannelController {
 private final YoutubeChannelRepository channels;
 public YoutubeChannelController(YoutubeChannelRepository channels){this.channels=channels;}
 @GetMapping("/channels") public List<ChannelResponse> catalog(@RequestParam(required=false) String category){return channels.findByApprovedTrueAndVisibleTrueOrderByNameAsc().stream().filter(c->category==null||category.isBlank()||c.getCategory().equalsIgnoreCase(category.trim())).map(ChannelResponse::from).toList();}
 @GetMapping("/admin/channels") public List<ChannelResponse> all(){return channels.findAll().stream().map(ChannelResponse::from).toList();}
 @PostMapping("/admin/channels") @ResponseStatus(HttpStatus.CREATED) public ChannelResponse create(@Valid @RequestBody ChannelRequest r){return ChannelResponse.from(channels.save(new YoutubeChannel(r.name().trim(),r.channelUrl().trim(),blank(r.playlistUrl()),r.category().trim(),r.approved(),r.visible())));}
 @PutMapping("/admin/channels/{id}") public ChannelResponse update(@PathVariable UUID id,@Valid @RequestBody ChannelRequest r){var c=channels.findById(id).orElseThrow(()->new IllegalArgumentException("Channel not found"));c.update(r.name().trim(),r.channelUrl().trim(),blank(r.playlistUrl()),r.category().trim(),r.approved(),r.visible());return ChannelResponse.from(channels.save(c));}
 private static String blank(String v){return v==null||v.isBlank()?null:v.trim();}
 public record ChannelRequest(@NotBlank @Size(max=160) String name,@NotBlank @Pattern(regexp="https://(www\\.)?(youtube\\.com|youtu\\.be)/.+") @Size(max=500) String channelUrl,@Pattern(regexp="^$|https://(www\\.)?(youtube\\.com|youtu\\.be)/.+") @Size(max=500) String playlistUrl,@NotBlank @Size(max=100) String category,boolean approved,boolean visible){}
 public record ChannelResponse(UUID id,String name,String url,String playlist,String category,boolean approved,boolean visible){static ChannelResponse from(YoutubeChannel c){return new ChannelResponse(c.getId(),c.getName(),c.getChannelUrl(),c.getPlaylistUrl(),c.getCategory(),c.isApproved(),c.isVisible());}}
}
